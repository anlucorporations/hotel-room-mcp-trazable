// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {
    ERC721URIStorage
} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import {ERC2981} from "@openzeppelin/contracts/token/common/ERC2981.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";

import {IHotelNights} from "./IHotelNights.sol";
import {DateLib} from "./libraries/DateLib.sol";

/**
 * @title HotelNights — noches de hotel como NFTs (Hotel Marina del Sol)
 * @notice Cada NFT es una noche (habitación × fecha). FASE 1: minteo al inventario del hotel
 *         y venta primaria (100 % a tesorería, sin royalty). El mercado secundario con
 *         royalty (pull payments), pausa, withdraw y burn llegan en FASE 2.
 *
 * Seguridad (RNF-14): CEI + `nonReentrant` en `buy`; guard de transferencias con transient
 * storage (EIP-1153, ADR-07) que bloquea `transferFrom` directos (`DirectTransferDisabled`);
 * validación de inputs en `mint`; `Pausable`.
 *
 * @dev D-06 + D-10 (royalty inmutable por construcción): `royaltyInfo` NO lee configuración
 *      gobernable; deriva el tipo de la habitación del `tokenId` a partir del **registro dinámico
 *      de habitaciones** (`_roomTypeName`, D-10) y aplica 500 bps (5 %) a simple/doble y 1000 bps
 *      (10 %) a suite, con `treasury` como receptor. No existe setter de royalty: nadie puede
 *      alterarlo. El suelo de reventa (`minListingPrice`) sí es gobernable por `DEFAULT_ADMIN_ROLE`.
 *
 * @dev AUTORIDAD (MAJOR#1, opción B): `owner()` (de `Ownable2Step`) es **meramente
 *      informativo** y NO gobierna ninguna función de negocio — ninguna usa el modificador
 *      `onlyOwner`. El control real recae en `AccessControl`: `DEFAULT_ADMIN_ROLE` administra
 *      todos los roles, `setTreasury` y `setMinListingPrice`, y cada operación restringida
 *      exige su rol específico (`MINTER_ROLE`, `RECEPTION_ROLE`, `PAUSER_ROLE`,
 *      `BURNER_ROLE`, `TREASURER_ROLE`).
 *      Por tanto, `transferOwnership`/`acceptOwnership` NO ceden el control del contrato: la
 *      cesión REAL de gobernanza se hace concediendo `DEFAULT_ADMIN_ROLE` al nuevo admin
 *      (`grantRole`) y renunciando el antiguo (`renounceRole`). Se conserva `Ownable2Step`
 *      por compatibilidad con herramientas/marketplaces que leen `owner()`; la UI aclara su
 *      carácter informativo en otra ola de trabajo.
 */
contract HotelNights is
    IHotelNights,
    ERC721URIStorage,
    ERC2981,
    AccessControl,
    Pausable,
    ReentrancyGuard,
    Ownable2Step
{
    // ── Roles (ADR-06) ────────────────────────────────────────────────────────
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant RECEPTION_ROLE = keccak256("RECEPTION_ROLE"); // D-05: check-in
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant BURNER_ROLE = keccak256("BURNER_ROLE");
    bytes32 public constant TREASURER_ROLE = keccak256("TREASURER_ROLE");
    /// @notice RF-08 (C1, 2026-10-13): ajusta el royalty por tipo dentro del rango permitido.
    bytes32 public constant ROYALTY_ADMIN_ROLE = keccak256("ROYALTY_ADMIN_ROLE");
    /// @notice C2 (2026-10-15): autoriza al contrato `NightAuction` a cerrar una subasta primaria
    ///         (`settleAuction`). Se concede **al contrato** en el despliegue, nunca a una wallet.
    bytes32 public constant AUCTION_ROLE = keccak256("AUCTION_ROLE");

    // ── Límites de configuración ───────────────────────────────────────────────
    uint256 public constant BURN_BATCH_MAX = 50; // CU-13 (docs/SRS.md §9)

    /// @dev D-06: suelo inicial de reventa, fijado por construcción. El valor vigente
    ///      (`minListingPrice`) arranca aquí; `DEFAULT_ADMIN_ROLE` puede ajustarlo después.
    uint256 public constant DEFAULT_MIN_LISTING_PRICE = 0.01 ether;

    /// @dev RF-08 (C1): tope duro del royalty configurable (20 %).
    uint96 public constant ROYALTY_BPS_MAX = 2000;

    /// @dev RF-08 (C1): royalties INICIALES por tipo, iguales a los de D-06. `ROYALTY_ADMIN_ROLE`
    ///      los puede cambiar después dentro de 0–2000 bps; el valor vigente vive en `_royaltyBps`.
    uint96 public constant DEFAULT_ROYALTY_BPS_STANDARD = 500; // 5 %: simple y doble
    uint96 public constant DEFAULT_ROYALTY_BPS_SUITE = 1000; // 10 %: suite

    /// @dev Royalty vigente POR TIPO de habitación (clave = keccak256 del nombre del tipo).
    mapping(bytes32 roomTypeHash => uint96 bps) private _royaltyBps;

    /// @dev Tipo "suite" del vocabulario de habitaciones (D-10), comparado por hash.
    bytes32 private constant SUITE_TYPE_HASH = keccak256("suite");

    /// @dev `tokenId = room · ROOM_MULTIPLIER + AAAAMMDD` (Decisión 3).
    uint256 private constant ROOM_MULTIPLIER = 100_000_000;

    /// @dev Slot de almacenamiento transitorio (EIP-1153) del guard de transferencias.
    ///      Literal = keccak256("hotelnights.transfer.guard.v1") (el assembly exige constante numérica).
    uint256 private constant TRANSFER_GUARD_SLOT =
        0x313242c84e2cbee060723c1ebf1632290121b39b24413eed484819ba30f22f9c;

    // ── Estado ─────────────────────────────────────────────────────────────────
    /// @inheritdoc IHotelNights
    address public override treasury;

    /// @inheritdoc IHotelNights
    uint256 public override minListingPrice = DEFAULT_MIN_LISTING_PRICE;

    mapping(uint256 tokenId => uint256 priceWei) private _price;
    mapping(uint256 tokenId => bool sold) private _soldOnce;

    /// @dev D-05: noche consumida por check-in on-chain (RECEPTION). Una vez marcada no se
    ///      puede listar ni revender: es el ancla irreversible anti-doble-gasto del hotel.
    mapping(uint256 tokenId => bool checkedIn) private _checkedIn;

    // Registro dinámico de habitaciones (D-3, D-10, D-13, D-14): la BD es la fuente única y el
    // contrato se alimenta desde ella. Arranca VACÍO (D-13); `RoomMaster` queda como semilla de
    // carga y referencia histórica (D-14), no como autoridad.
    mapping(uint256 room => bool registered) private _roomRegistered;
    mapping(uint256 room => string roomType) private _roomTypeName;
    mapping(uint256 room => bytes32 contentHash) private _publicationHash;

    // Mercado secundario (FASE 2)
    mapping(uint256 tokenId => Listing) private _listings;
    mapping(address account => uint256 amount) private _pending; // pull payments (ADR-15)
    uint256 private _totalPending; // suma de _pending: protege los fondos de usuarios en withdraw

    /**
     * @param treasury_ Receptor de la venta primaria y del royalty ERC-2981.
     * @dev El segundo argumento (bps de royalty) que existía por compatibilidad **se eliminó**:
     *      el royalty vive en `_royaltyBps` con valores iniciales por tipo (C1, 2026-10-13) y lo
     *      gobierna `ROYALTY_ADMIN_ROLE`, así que un parámetro de constructor no aportaba nada.
     */
    constructor(address treasury_)
        ERC721("Hotel Marina del Sol Nights", "HMSN")
        Ownable(msg.sender)
    {
        if (treasury_ == address(0)) {
            revert ZeroAddress();
        }

        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);

        // RF-08 (C1): royalties iniciales por tipo. El rol de royalty NO se concede aquí: lo
        // asigna el script de despliegue (bootstrap, ADR-06) a quien corresponda.
        _royaltyBps[keccak256(bytes("simple"))] = DEFAULT_ROYALTY_BPS_STANDARD;
        _royaltyBps[keccak256(bytes("doble"))] = DEFAULT_ROYALTY_BPS_STANDARD;
        _royaltyBps[keccak256(bytes("suite"))] = DEFAULT_ROYALTY_BPS_SUITE;

        treasury = treasury_;
        emit TreasuryUpdated(address(0), treasury_);
    }

    // ── Minteo (CU-02) ──────────────────────────────────────────────────────────
    /// @inheritdoc IHotelNights
    function mint(uint256 room, uint256 dateYYYYMMDD, uint256 price, string calldata metadataURI)
        external
        override
        onlyRole(MINTER_ROLE)
        whenNotPaused
        returns (uint256 tokenId)
    {
        if (!_roomRegistered[room]) revert RoomNotRegistered(room);
        if (!DateLib.isInRange(dateYYYYMMDD)) revert InvalidDate();
        if (price == 0) revert InvalidPrice();
        if (dateYYYYMMDD < _todayYYYYMMDD()) revert PastDate();

        tokenId = room * ROOM_MULTIPLIER + dateYYYYMMDD;
        if (_ownerOf(tokenId) != address(0)) revert DuplicateNight(tokenId);

        _price[tokenId] = price;
        _mint(treasury, tokenId); // inventario del hotel (ADR-16); `_mint` evita el receiver check
        _setTokenURI(tokenId, metadataURI); // CID fijado: `tokenURI` resoluble desde este bloque

        emit Mint(tokenId, room, dateYYYYMMDD, _roomTypeName[room], price);
    }

    // ── Compra primaria (CU-05) ──────────────────────────────────────────────────
    /// @inheritdoc IHotelNights
    function buy(uint256 tokenId) external payable override nonReentrant whenNotPaused {
        address seller = _ownerOf(tokenId);
        if (seller == address(0) || _soldOnce[tokenId]) revert NightNotAvailable(tokenId);
        // D-05: una noche ya consumida (check-in) no vuelve a venderse ni siquiera como primaria.
        // Sin este guard, recepción podía cerrar una noche de inventario (walk-in) y esa misma
        // noche seguía siendo comprable en la tienda: la garantía de "no doble uso" quedaba a
        // medias. `list`/`buyResale` ya la bloquean por la vía secundaria.
        if (_checkedIn[tokenId]) revert NightNotAvailable(tokenId);
        if (_isExpired(tokenId)) revert NightExpired(tokenId);

        uint256 price = _price[tokenId];
        if (msg.value != price) revert IncorrectPayment(price, msg.value);

        // Effects (CEI): marcar vendida antes de cualquier interacción.
        _soldOnce[tokenId] = true;
        // Higiene de estado (MINOR#1): el inventario del hotel no debería tener listados, pero
        // si alguno sobreviviera no debe persistir tras la primaria — el nuevo dueño no hereda
        // un listado ajeno. `list()` ya exige `soldOnce`, así que esto es defensa en profundidad.
        delete _listings[tokenId];
        emit Sale(tokenId, seller, msg.sender, price, SaleType.PRIMARY);

        // Interaction 1: transferir el NFT (autorizado por el guard transient).
        _unlockTransfer();
        _safeTransfer(seller, msg.sender, tokenId, "");

        // Interaction 2: 100 % del importe a tesorería (la primaria no paga royalty).
        // `treasury` DEBE poder recibir ETH (EOA o Safe); un contrato que revierta en
        // `receive` bloquearía la primaria hasta un `setTreasury` (riesgo bajo: es el hotel).
        (bool ok,) = payable(treasury).call{value: price}("");
        if (!ok) revert EthTransferFailed();
    }

    // ── Cierre de subasta primaria (C2 · RF-13) ───────────────────────────────
    /// @inheritdoc IHotelNights
    /// @dev El importe **no** entra aquí: `NightAuction` custodia las pujas y pone el importe a
    ///      disposición del hotel por *pull payment* (`withdraw`). Esta función solo completa la
    ///      venta primaria: marca `soldOnce`, limpia el listado y entrega la noche.
    function settleAuction(uint256 tokenId, address winner, uint256 priceWei)
        external
        override
        onlyRole(AUCTION_ROLE)
        whenNotPaused
        nonReentrant
    {
        if (winner == address(0)) revert InvalidWinner();
        if (priceWei == 0) revert InvalidPrice();

        address seller = _ownerOf(tokenId);
        if (seller == address(0) || _soldOnce[tokenId]) revert NightNotAvailable(tokenId);
        if (_checkedIn[tokenId]) revert NightNotAvailable(tokenId);
        if (_isExpired(tokenId)) revert NightExpired(tokenId);

        // Effects (CEI): la misma marca que una compra primaria, para que el ganador pueda listar
        // y hacer check-in, y para que la noche deje de ser inventario quemable del hotel.
        _soldOnce[tokenId] = true;
        delete _listings[tokenId];
        emit Sale(tokenId, seller, winner, priceWei, SaleType.PRIMARY);

        // Interaction: entrega al ganador. `_transfer` (sin `_safeTransfer`) a propósito: un
        // receptor que revierta en `onERC721Received` no debe poder bloquear la liquidación.
        _unlockTransfer();
        _transfer(seller, winner, tokenId);
    }

    // ── Check-in on-chain (D-05) ───────────────────────────────────────────────
    /**
     * @inheritdoc IHotelNights
     * @dev Ancla irreversible: recepción marca la noche como consumida. A partir de ahí la
     *      noche no puede listarse ni revenderse (ver `list`/`buyResale`). El token debe
     *      existir (mismo patrón que `buy`: `NightNotAvailable` si no hay dueño) **y haber
     *      tenido venta primaria**: el check-in acredita el consumo de una noche vendida, no es
     *      una vía para bloquear inventario del hotel, que quedaría invendible para siempre
     *      porque el marcado es irreversible.
     */
    function markCheckedIn(uint256 tokenId)
        external
        override
        onlyRole(RECEPTION_ROLE)
        whenNotPaused
    {
        if (_ownerOf(tokenId) == address(0)) revert NightNotAvailable(tokenId);
        if (!_soldOnce[tokenId]) revert NightNotSold(tokenId);
        if (_checkedIn[tokenId]) revert AlreadyCheckedIn(tokenId);

        _checkedIn[tokenId] = true;
        emit CheckedIn(tokenId, msg.sender, block.timestamp);
    }

    // ── Mercado secundario (CU-06/07) ─────────────────────────────────────────
    /// @inheritdoc IHotelNights
    function list(uint256 tokenId, uint256 price) external override {
        if (_ownerOf(tokenId) != msg.sender) revert NotOwner();
        // D-05: una noche ya consumida (check-in) no vuelve al mercado.
        if (_checkedIn[tokenId]) revert NightNotResellable(tokenId);
        // Solo se revende desde EN_PODER_CLIENTE (MINOR#5, docs/SRS.md §9): una noche que aún no tuvo
        // venta primaria es inventario DISPONIBLE del hotel y NO debe entrar por la vía SECONDARY.
        if (!_soldOnce[tokenId]) revert NightNotResellable(tokenId);
        if (price == 0) revert InvalidPrice();
        // D-06: suelo anti-evasión de royalty. Se evalúa al listar (el precio del listado queda
        // congelado hasta que el vendedor lo sobrescriba).
        if (price < minListingPrice) revert PriceBelowMinimum(price, minListingPrice);
        if (_isExpired(tokenId)) revert NightExpired(tokenId);

        _listings[tokenId] = Listing({price: price, active: true});
        emit Listed(tokenId, msg.sender, price);
    }

    /// @inheritdoc IHotelNights
    function unlist(uint256 tokenId) external override {
        if (_ownerOf(tokenId) != msg.sender) revert NotOwner();
        if (!_listings[tokenId].active) revert NotListed(tokenId);

        delete _listings[tokenId];
        emit Unlisted(tokenId);
    }

    /// @inheritdoc IHotelNights
    function buyResale(uint256 tokenId) external payable override nonReentrant whenNotPaused {
        Listing memory listing = _listings[tokenId];
        if (!listing.active) revert NotListed(tokenId);
        // D-05: si la noche se consumió (check-in) después de listarse, la reventa se bloquea
        // (mismo error que `list`: la noche ha dejado de ser revendible).
        if (_checkedIn[tokenId]) revert NightNotResellable(tokenId);
        if (_isExpired(tokenId)) revert NightExpired(tokenId);
        if (msg.value != listing.price) revert IncorrectPayment(listing.price, msg.value);

        address seller = _ownerOf(tokenId);
        // Royalty fuente única (ERC-2981, D-06): la MISMA función pública `royaltyInfo` que
        // consultan los marketplaces externos. `buyResale` no duplica la fórmula ni el tipo.
        (address royaltyReceiver, uint256 royaltyAmount) = royaltyInfo(tokenId, listing.price);
        uint256 sellerProceeds = listing.price - royaltyAmount;

        // Effects (CEI): cerrar listado, marcar vendida y acreditar pagos (pull, ADR-15).
        delete _listings[tokenId];
        _soldOnce[tokenId] = true; // ya cambió de manos: nunca burnable como inventario del hotel
        _credit(seller, sellerProceeds);
        _credit(royaltyReceiver, royaltyAmount);
        emit Sale(tokenId, seller, msg.sender, listing.price, SaleType.SECONDARY);
        emit RoyaltyPaid(tokenId, royaltyReceiver, royaltyAmount);

        // Interaction: transferir el NFT (autorizado por el guard transient).
        _unlockTransfer();
        _safeTransfer(seller, msg.sender, tokenId, "");
    }

    /// @inheritdoc IHotelNights
    function claim() external override nonReentrant {
        uint256 amount = _pending[msg.sender];
        if (amount == 0) revert NoFunds();

        _pending[msg.sender] = 0; // effects antes de la interacción (CEI)
        _totalPending -= amount;

        (bool ok,) = payable(msg.sender).call{value: amount}("");
        if (!ok) revert EthTransferFailed();
    }

    // ── Caducidad y burn (CU-13) ──────────────────────────────────────────────
    /// @inheritdoc IHotelNights
    function burnExpired(uint256[] calldata tokenIds)
        external
        override
        onlyRole(BURNER_ROLE)
        whenNotPaused
    {
        uint256 count = tokenIds.length;
        if (count > BURN_BATCH_MAX) revert BatchTooLarge(count, BURN_BATCH_MAX);

        for (uint256 i = 0; i < count; i++) {
            uint256 tokenId = tokenIds[i];
            if (_soldOnce[tokenId]) revert AlreadySold(tokenId); // noche de cliente: no se quema
            if (!_isExpired(tokenId)) revert NotExpired(tokenId);

            delete _listings[tokenId];
            _burn(tokenId);
            emit Burn(tokenId);
        }
    }

    // ── Administración (CU-12/14/15/16) ───────────────────────────────────────
    /// @inheritdoc IHotelNights
    function setMinListingPrice(uint256 newPrice) external override onlyRole(DEFAULT_ADMIN_ROLE) {
        // Cota inferior: un suelo de 0 equivaldría a desactivar la protección anti-elusión de
        // royalties (D-06) con una sola transacción, que es justo lo que se quiere evitar.
        if (newPrice == 0) revert InvalidPrice();
        minListingPrice = newPrice;
        emit MinListingPriceUpdated(newPrice);
    }

    /// @inheritdoc IHotelNights
    function royaltyBpsOf(string calldata roomType) external view override returns (uint96) {
        _checkRoomType(roomType);
        return _royaltyBps[keccak256(bytes(roomType))];
    }

    /// @inheritdoc IHotelNights
    function setRoyaltyBps(string calldata roomType, uint96 bps)
        external
        override
        onlyRole(ROYALTY_ADMIN_ROLE)
    {
        _checkRoomType(roomType);
        // Tope duro del pliego (RF-08): 0–2000 bps (0 %–20 %). El 0 se permite a propósito
        // (desactivar el royalty es una decisión legítima del hotel y queda auditable por evento).
        if (bps > ROYALTY_BPS_MAX) revert InvalidRoyaltyBps(bps);
        _royaltyBps[keccak256(bytes(roomType))] = bps;
        emit RoyaltyUpdated(roomType, bps);
    }

    /// @inheritdoc IHotelNights
    function pause() external override onlyRole(PAUSER_ROLE) {
        _pause();
    }

    /// @inheritdoc IHotelNights
    function unpause() external override onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    /// @inheritdoc IHotelNights
    function withdraw() external override onlyRole(TREASURER_ROLE) nonReentrant {
        // Solo el saldo residual: los fondos de reventas (pull) quedan reservados a sus dueños.
        uint256 amount = address(this).balance - _totalPending;
        if (amount == 0) revert NoFunds();

        (bool ok,) = payable(treasury).call{value: amount}("");
        if (!ok) revert EthTransferFailed();
        emit Withdrawn(treasury, amount);
    }

    /// @inheritdoc IHotelNights
    function setTreasury(address newTreasury) external override onlyRole(DEFAULT_ADMIN_ROLE) {
        if (newTreasury == address(0)) revert ZeroAddress();
        address oldTreasury = treasury;
        treasury = newTreasury;
        // El royalty no se almacena: `royaltyInfo` lee `treasury` en cada consulta, así que el
        // cambio de receptor es inmediato y no requiere sincronizar nada (D-06).
        emit TreasuryUpdated(oldTreasury, newTreasury);
    }

    // ── Registro dinámico de habitaciones (D-3, D-10, D-18) ────────────────────
    /// @inheritdoc IHotelNights
    function registerRoom(uint256 room, string calldata roomType)
        external
        override
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        if (room == 0) revert InvalidRoom(room);
        if (_roomRegistered[room]) revert RoomAlreadyRegistered(room);
        _checkRoomType(roomType);

        _roomRegistered[room] = true;
        _roomTypeName[room] = roomType;
        emit RoomRegistered(room, roomType);
    }

    /// @inheritdoc IHotelNights
    function updateRoomType(uint256 room, string calldata roomType)
        external
        override
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        if (!_roomRegistered[room]) revert RoomNotRegistered(room);
        _checkRoomType(roomType);

        _roomTypeName[room] = roomType;
        emit RoomTypeUpdated(room, roomType);
    }

    /// @inheritdoc IHotelNights
    function publishRoom(uint256 room, bytes32 contentHash)
        external
        override
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        if (!_roomRegistered[room]) revert RoomNotRegistered(room);
        if (contentHash == bytes32(0)) revert InvalidContentHash();

        _publicationHash[room] = contentHash;
        emit RoomPublished(room, contentHash, block.timestamp);
    }

    /// @inheritdoc IHotelNights
    function isRoomRegistered(uint256 room) external view override returns (bool) {
        return _roomRegistered[room];
    }

    /// @inheritdoc IHotelNights
    function roomTypeOf(uint256 room) external view override returns (string memory) {
        return _roomTypeName[room];
    }

    /// @inheritdoc IHotelNights
    function publicationHashOf(uint256 room) external view override returns (bytes32) {
        return _publicationHash[room];
    }

    function _credit(address account, uint256 amount) private {
        if (amount == 0) return;
        _pending[account] += amount;
        _totalPending += amount;
    }

    // ── Vistas ────────────────────────────────────────────────────────────────
    /// @inheritdoc IHotelNights
    function priceOf(uint256 tokenId) external view override returns (uint256) {
        return _price[tokenId];
    }

    /// @inheritdoc IHotelNights
    function soldOnce(uint256 tokenId) external view override returns (bool) {
        return _soldOnce[tokenId];
    }

    /// @inheritdoc IHotelNights
    function isCheckedIn(uint256 tokenId) external view override returns (bool) {
        return _checkedIn[tokenId];
    }

    /// @inheritdoc IHotelNights
    function isExpired(uint256 tokenId) external view override returns (bool) {
        return _isExpired(tokenId);
    }

    /// @inheritdoc IHotelNights
    function listingOf(uint256 tokenId) external view override returns (Listing memory) {
        return _listings[tokenId];
    }

    /// @inheritdoc IHotelNights
    function pendingWithdrawals(address account) external view override returns (uint256) {
        return _pending[account];
    }

    /// @inheritdoc IHotelNights
    function totalPending() external view override returns (uint256) {
        return _totalPending;
    }

    /// @inheritdoc IHotelNights
    function burnBatchMax() public pure override returns (uint256) {
        return BURN_BATCH_MAX;
    }

    /// @inheritdoc IHotelNights
    function royaltyInfo(uint256 tokenId, uint256 salePrice)
        public
        view
        override(ERC2981, IHotelNights)
        returns (address receiver, uint256 royaltyAmount)
    {
        receiver = treasury;
        royaltyAmount = (salePrice * _royaltyBpsOf(tokenId)) / _feeDenominator();
    }

    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721URIStorage, ERC2981, AccessControl)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }

    // ── Internos ─────────────────────────────────────────────────────────────────
    /**
     * @dev Guard de transferencias (ADR-07). Mint (`from==0`) y burn (`to==0`) se permiten;
     *      una transferencia real exige que `buy`/`buyResale` hayan puesto la marca transient
     *      justo antes (se consume aquí, de modo que cada desbloqueo autoriza un único
     *      movimiento). Al ser transient, se autolimpia al final de la tx incluso si revierte.
     */
    function _update(address to, uint256 tokenId, address auth)
        internal
        override(ERC721)
        returns (address)
    {
        address from = _ownerOf(tokenId);
        if (from != address(0) && to != address(0)) {
            if (!_isTransferUnlocked()) revert DirectTransferDisabled();
            _consumeTransferUnlock();
        }
        return super._update(to, tokenId, auth);
    }

    function _todayYYYYMMDD() private view returns (uint256) {
        return DateLib.todayYYYYMMDD(block.timestamp);
    }

    function _isExpired(uint256 tokenId) private view returns (bool) {
        return (tokenId % ROOM_MULTIPLIER) < _todayYYYYMMDD();
    }

    /**
     * @dev RF-08 (C1): bps del royalty vigentes del TIPO de la habitación, leídos de
     *      `_royaltyBps` (configurables por `ROYALTY_ADMIN_ROLE`). La inicialización la hace el
     *      constructor y `_checkRoomType` garantiza el vocabulario. Un `tokenId` cuya habitación
     *      no está registrada devuelve 0 bps en vez de revertir: `royaltyInfo` es una vista
     *      ERC-2981 que los marketplaces pueden consultar con cualquier id.
     */
    function _royaltyBpsOf(uint256 tokenId) private view returns (uint96) {
        uint256 room = tokenId / ROOM_MULTIPLIER;
        if (!_roomRegistered[room]) return 0;
        return _royaltyBps[keccak256(bytes(_roomTypeName[room]))];
    }

    /// @dev D-10: el tipo persistido debe ser uno de los tres del maestro.
    function _checkRoomType(string calldata roomType) private pure {
        bytes32 typeHash = keccak256(bytes(roomType));
        if (
            typeHash != keccak256("simple") && typeHash != keccak256("doble")
                && typeHash != SUITE_TYPE_HASH
        ) {
            revert InvalidRoomType(roomType);
        }
    }

    function _unlockTransfer() private {
        assembly {
            tstore(TRANSFER_GUARD_SLOT, 1)
        }
    }

    function _consumeTransferUnlock() private {
        assembly {
            tstore(TRANSFER_GUARD_SLOT, 0)
        }
    }

    function _isTransferUnlocked() private view returns (bool unlocked) {
        assembly {
            unlocked := tload(TRANSFER_GUARD_SLOT)
        }
    }
}
