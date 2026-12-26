/* Port dari Brilliant-Chess (MIT, © 2025 Delo) — jangan sunting massal tanpa cek README. */
import { Coronation } from "./komponen/index.js";
import { HIGHLIGHT_COLORS, PIECES_VALUES } from "./data/index.js";
import { deformatSquare, formatSquare } from "../../mesin/engine.js";
import { adaptSquare, flipBoard, getCastleRookFromSquare, getCastleRookToSquare } from "./util/index.js";
import { memo, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Chess, KING, PAWN, QUEEN, WHITE } from "chess.js";
import { ConfigContext, boardThemes } from "../../../../modul/sesi/preferensi.js";
import { Arrow, PapanVisual } from "../../../../components/chess/index.js";
import { daftarGridPapan, orientasiEfektif, petakTerang, titikKePetak, petakKeyboard, buatControllerInteraksi, buatControllerAnimasi, periksaIntentLangkah, aksiPilihan, buatIntentLangkah, GESER_ISEPIC, durasiAnimasiPapan } from "../../../../modul/papan/index.js";
import { RatingSVG, ResultSVG, PieceSVG } from "../../../../components/svg/index.js";
// Kecepatan luncuran bidak: sumber bersama di modul/papan/gerak.js.
// Nilai isepic-chess-ui: 300 ms, kurva `ease`.
import { aturVolumePengguna, aturKoleksiPengguna, aturSuaraAktif, mainkanSuara, suaraLangkah } from "../../../../lib/suara.js";
// Kecepatan animasi bidak (adopsi En Croissant: fast/normal/slow). "normal"
// memakai durasi isepic-chess-ui semula; sakelar animateMoves tetap menjadi
// sakelar nyala/mati terpisah sehingga perilaku bawaan tidak berubah.
/* Array kosong STABIL untuk `castleRookMove` ketika langkah bukan rokade —
   dependensi efek animasi harus identik antar-render agar luncuran tidak
   di-restart oleh render yang tidak berkaitan. */
const KOSONG_TANPA_GESER = Object.freeze([]);

function Piece(props) {
  const { boardRef, pieceRef, castleRookRef, moved, isCastleRook, pieceColor, pieceSymbol, pieceSet, drag, setDrag, id, squareSize, setPlaying, isCoronating, bolehSeret, kotakDariKursor, onLepasSentuh, cleanArrows, eraseArrowsOnClick, onEditorKlik, onEditorPindah, dataBidak, fen, white, controller } = props;
  const [movement, setMovement] = useState({ x: 0, y: 0 });
  const bersihRef = useRef(null);
  // Document listeners survive renders: use the current board geometry and
  // move callback rather than the position captured on pointerdown.
  const sentuhRef = useRef({ kotakDariKursor, onLepasSentuh });
  sentuhRef.current = { kotakDariKursor, onLepasSentuh };
  /*
   * Drag memasang tiga listener di `document` dan menulis kursor <body>.
   * Bila bidak ini dilepas di tengah drag (partai baru dimuat, komponen
   * dibongkar), tanpa pelepasan berikut listener-nya menetap di document dan
   * kursor situs terkunci "grabbing" sampai halaman dimuat ulang.
   */
  useEffect(() => () => bersihRef.current?.(), []);
  const kunciInteraksiRef = useRef({ fen, white });
  useLayoutEffect(() => {
    const lama = kunciInteraksiRef.current;
    kunciInteraksiRef.current = { fen, white };
    if ((lama.fen !== fen || lama.white !== white) && bersihRef.current) {
      bersihRef.current();
      setMovement({ x: 0, y: 0 });
      setDrag({ is: false, id: "" });
    }
  }, [fen, white, setDrag]);
  if (isCoronating) return;
  /*
   * Batas seret HARUS dibaca dari `getBoundingClientRect()` papan, bukan
   * `offsetLeft`/`offsetTop` seperti upstream.
   *
   * `offset*` dihitung terhadap offsetParent terdekat — di situs ini `<main>`
   * ber-`relative` di areaKerja.jsx — sehingga:
   *   1. tidak memuat jarak papan ke tepi viewport (tinggi bilah navigasi atas
   *      di mobile, lebar bilah kiri di desktop), dan
   *   2. tidak ikut berkurang saat `<main>`/halaman di-scroll,
   * padahal pembandingnya (`e.clientX`/`e.clientY`) SELALU koordinat viewport.
   * Selisih kedua ruang koordinat itu membuat kursor "di-clamp" lebih awal:
   * bidak tertahan puluhan piksel dari kursor di tepi kanan/bawah papan dan
   * terasa terangkat jauh, tidak lagi di tengah kursor.
   */
  function batasSeret() {
    const board = boardRef.current;
    if (!board) return null;
    const rect = board.getBoundingClientRect();
    // Papan belum diukur (render pertama, jsdom): tanpa batas — memaksa clamp
    // ke rect kosong justru membekukan bidak di titik nol.
    if (!rect.width || !rect.height) return null;
    // Batasnya = tepi papan persis, jadi selama kursor di atas papan bidak
    // SELALU tepat di tengah kursor; yang dibatasi hanya kursor yang sudah
    // keluar papan (bidak berhenti di tepi, tidak terbang ke luar layar).
    return {
      minX: rect.left,
      maxX: rect.right,
      minY: rect.top,
      maxY: rect.bottom
    };
  }
  // Pusat bidak dikunci tepat di bawah kursor (pola chessground/Lichess).
  function gerakIkutKursor(clientX, clientY, startPosition) {
    const batas = batasSeret();
    const x = batas ? Math.min(Math.max(clientX, batas.minX), batas.maxX) : clientX;
    const y = batas ? Math.min(Math.max(clientY, batas.minY), batas.maxY) : clientY;
    return { x: x - startPosition.x, y: y - startPosition.y };
  }
  function handlePieceDragStart(e) {
    if (e.button !== 0) return;
    /*
     * Bidak lawan tidak boleh diangkat. chess.js tidak menghasilkan langkah
     * untuknya, jadi drag-nya buntu: bidak melompat mengikuti kursor lalu
     * balik sendiri, dan kotaknya tetap tersorot sebagai "terpilih" sampai
     * FEN berganti. Ditutup di pintu masuk, bukan lewat efek pembersih.
     */
    if (!bolehSeret || controller.aktif) return;
    /*
     * Hentikan gestur seleksi teks bawaan peramban. Tanpa preventDefault,
     * mousedown+mousemove saat menyeret bidak ikut "mengeblok" teks di sekitar
     * papan: koordinat file/rank di tepi papan DAN notasi/status di panel
     * samping (PanelLayar ber-`select-text`). Ini pola chessground/chess.com/
     * lichess: preventDefault pada mousedown mematikan seleksi native SELAMA
     * seret, sementara daftar langkah tetap bisa disalin saat tidak menyeret.
     * Jalur sentuh/pena sudah memanggil preventDefault di handlePointerStart.
     */
    e.preventDefault();
    controller.mulai({ dari: id, terpilihSebelumnya: drag.id === id, metode: "petak" });
    const element = e.currentTarget;
    const elemenRect = element.getBoundingClientRect();
    const startPosition = { x: elemenRect.x + elemenRect.width / 2, y: elemenRect.y + elemenRect.height / 2 };
    function cleanUp() {
      controller.batal();
      document.body.style.cursor = "";
      bersihRef.current = null;
    }
    function pieceDragCancel(e2) {
      // Event mousedown yang MEMULAI drag ini ikut merambat sampai `document`
      // (listener baru didaftarkan di tengah perambatan) — abaikan agar drag
      // tidak langsung dibatalkan oleh event-nya sendiri. Perbandingan
      // memakai nativeEvent karena React memanggil handler dengan event
      // sintetis. Pembatalan yang benar terjadi pada klik berikutnya.
      if (e2 === e.nativeEvent) return;
      setMovement({ x: 0, y: 0 });
      setDrag({ is: false, id: "" });
      cleanUp();
    }
    function pieceDrag(e2) {
      /* `button` pada mousemove tidak bisa diandalkan (peramban modern
         melaporkannya 0 tanpa peduli tombol mana yang tertahan) — yang benar
         `buttons`. Tidak ada tombol tertahan berarti mouseup-nya terlewat
         (tombol dilepas di luar jendela/tab): akhiri drag di sini supaya
         bidak tidak terus menempel pada kursor. */
      if (typeof e2.buttons === "number" && e2.buttons === 0) {
        pieceDragCancel(e2);
        return;
      }
      handlePieceDrag(e2, startPosition);
    }
    function pieceDragStop(e2) {
      if (e2.button !== 0) return;
      handlePieceDragStop(e2);
      cleanUp();
    }
    controller.pasangListeners(document, [["mousedown", pieceDragCancel], ["mousemove", pieceDrag], ["mouseup", pieceDragStop]]);
    bersihRef.current = cleanUp;
    document.body.style.cursor = "grabbing";
    setMovement(gerakIkutKursor(e.clientX, e.clientY, startPosition));
    setPlaying(false);
    setDrag({ is: true, id });
  }
  function handlePieceDrag(e, startPosition) {
    setMovement(gerakIkutKursor(e.clientX, e.clientY, startPosition));
    // `keyHasChanged` ala chessground: gestur ini pernah meninggalkan kotak
    // asal, walau nanti kembali lagi.
    controller.gerak({ pointerId: e.pointerId, petak: sentuhRef.current.kotakDariKursor?.(e.clientX, e.clientY) });
  }
  function handlePieceDragStop(e) {
    /*
     * Aturan chessground — library papan yang dipakai Lichess dan en-croissant
     * (`@lichess-org/chessground`, `src/drag.ts` → `end()`, sama di v10.1.1):
     *
     *   (orig === previouslySelected || keyHasChanged) && (orig === dest || !dest)
     *       → unselect
     *
     * Artinya: bidak yang SUDAH terpilih, lalu diangkat dan dilepas di
     * kotaknya sendiri (atau di luar papan) = batal pilih, titik petunjuk
     * mati. Klik berikutnya memilih lagi → on/off/on/off.
     *
     * Port lama memakai jarak piksel dari TENGAH kotak (`|movement| <=
     * squareSize/2`) dengan `startPosition` dibaca dari
     * `getBoundingClientRect()` bidak. Rect itu bergeser selama animasi
     * langkah (`GESER_ISEPIC`: 300 ms ease, `transform` WAAPI di
     * `animateMove`), jadi klik kedua di
     * tempat yang sama bisa terhitung "pindah" dan titik petunjuk tidak mati;
     * lepas di luar papan juga tidak pernah membatalkan pilihan. Membandingkan
     * KOTAK — bukan piksel — tidak bergantung pada rect bidak sama sekali.
     */
    const kotakAkhir = sentuhRef.current.kotakDariKursor ? sentuhRef.current.kotakDariKursor(e.clientX, e.clientY) : id;
    const { batalPilihan: batalPilih, pindah } = controller.lepas({ pointerId: e.pointerId, petak: kotakAkhir });
    setMovement({ x: 0, y: 0 });
    if (onEditorPindah && pindah && kotakAkhir !== id) {
      onEditorPindah(id, kotakAkhir || null);
      setDrag({ is: false, id: "" });
    } else if (onEditorKlik && kotakAkhir === id) {
      onEditorKlik(id, drag.id);
    } else {
      setDrag({ is: false, id: batalPilih ? "" : id });
    }
  }

  function handlePointerStart(e) {
    // Mouse keeps the existing drag/right-click implementation. Touch and pen
    // use pointer capture so a release over another square (or outside the
    // board) is still received even while the board ignores hit testing.
    if (e.pointerType === "mouse" || e.button !== 0 || e.isPrimary === false || !bolehSeret || controller.aktif) return;
    e.preventDefault(); // suppress the synthetic mouse sequence for this gesture
    const pointerId = e.pointerId;
    const element = e.currentTarget;
    const rect = element.getBoundingClientRect();
    const startPosition = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    controller.mulai({ dari: id, pointerId, terpilihSebelumnya: drag.id === id, metode: "petak" }, element);
    const bersihkan = () => {
      controller.batal(pointerId);
      bersihRef.current = null;
    };
    const bergerak = (event) => {
      if (event.pointerId === pointerId) handlePieceDrag(event, startPosition);
    };
    const selesai = (event) => {
      if (event.pointerId !== pointerId) return;
      const tujuan = sentuhRef.current.kotakDariKursor?.(event.clientX, event.clientY);
      const pindah = tujuan && tujuan !== id && sentuhRef.current.onLepasSentuh?.(id, tujuan);
      if (pindah) {
        setMovement({ x: 0, y: 0 });
        setDrag({ is: false, id: "" });
      } else {
        handlePieceDragStop(event);
      }
      bersihkan();
    };
    const batal = (event) => {
      if (event.pointerId !== pointerId) return;
      setMovement({ x: 0, y: 0 });
      setDrag({ is: false, id: "" });
      bersihkan();
    };
    controller.pasangListeners(document, [["pointermove", bergerak], ["pointerup", selesai], ["pointercancel", batal], ["lostpointercapture", batal]]);
    bersihRef.current = bersihkan;
    if (eraseArrowsOnClick) cleanArrows();
    setMovement(gerakIkutKursor(e.clientX, e.clientY, startPosition));
    setPlaying(false);
    setDrag({ is: true, id });
  }

  return <div
    data-dontcleandrag={true}
    data-bidak={dataBidak ? (pieceColor === WHITE ? pieceSymbol.toUpperCase() : pieceSymbol.toLowerCase()) : undefined}
    onMouseDown={handlePieceDragStart}
    onPointerDown={handlePointerStart}
    ref={moved ? pieceRef : isCastleRook ? castleRookRef : null}
    className="w-full relative h-full z-[20] cursor-grab"
    style={{ top: movement.y || "", left: movement.x || "", zIndex: drag.is && drag.id === id ? 100 : "", transition: "none", touchAction: bolehSeret ? "none" : "auto" }}
  >
            {PapanVisual.bidak({ className: "*:pointer-events-none", dataset: { "dontcleandrag": true }, piece: pieceSymbol, color: pieceColor, size: squareSize, set: pieceSet, adaptif: false, komponen: PieceSVG })}
        </div>;
}
function Board(props) {
  const [hoverDrag, setHoverDrag] = useState("");
  const [coronation, setCoronation] = useState({ choosing: false, movement: [] });
  const [coronationKeluar, setCoronationKeluar] = useState(null);
  const [kotakFokus, setKotakFokus] = useState("e2");
  const idPetunjuk = useId();
  const t = props.t || ((kunci) => kunci);
  const { boardTheme, pieceSet, usedRatings, highlightByRating, showArrows, arrowAfterMove, showLegalMoves, animateMoves, boardSoundsRef, coordinates = "edge", moveHighlight = true, autoPromote = false, eraseArrowsOnClick = true, animationSpeed = "normal", suaraAktif = true } = props;
  const modeEditor = !!props.editor;
  const boardRef = useRef(null);
  const pieceRef = useRef(null);
  const castleRookRef = useRef(null);
  const currentArrowRef = useRef([]);
  const warnaPanahRef = useRef(null);
  const editorKlikRef = useRef(null);
  const dragTimerRef = useRef(0);
  const controllerRef = useRef(null);
  if (!controllerRef.current) controllerRef.current = buatControllerInteraksi();
  const controllerInteraksi = controllerRef.current;
  const animasiLangkahRef = useRef(null);
  const selesaiAnimasiRef = useRef(null);
  selesaiAnimasiRef.current = { fen: props.fen, callback: props.onAnimasiSelesai };
  if (!animasiLangkahRef.current) animasiLangkahRef.current = buatControllerAnimasi({ saatSelesai: () => { const { fen, callback } = selesaiAnimasiRef.current; callback?.(fen); }, saatGagal: (error) => console.error("Gagal menganimasikan langkah:", error) });
  useEffect(() => () => animasiLangkahRef.current.batalSemua(), []);
  // Kunci transisi yang SUDAH dianimasikan (lihat efek animasi) — menjaga
  // satu langkah tidak meluncur dua kali walau efek berjalan ulang.
  const kunciAnimasiRef = useRef(null);
  // Kunci posisi yang SUDAH dibunyikan — satu perubahan posisi = satu bunyi.
  const kunciSuaraRef = useRef(null);
  useEffect(() => () => clearTimeout(dragTimerRef.current), []);
  const { drag, bestMoveSan, setDrag, pushArrow, cleanArrows, setMaterialAdvantage, setPlaying, analyzingMove, arrows, previousStaticEvals, kandidat, sacrifice, boardSize, bestMove, previousBestMove, moveRating: moveRating2, forward, white, animation, gameEnded, capture, nextCapture, castle, nextCastle, setAnimation, result: result2, analyzeMove } = props;
  // `white` tetap milik logika mode; `whiteVisual` hanya menentukan geometri
  // yang terlihat. Ini mencegah override global mengubah giliran atau suara.
  const whiteVisual = (props.orientasiVisual ?? (white ? "w" : "b")) === "w";
  const fen = props.fen;
  const nextFen = props.nextFen;
  const posisiAnimasiRef = useRef({ fen, white: whiteVisual });
  useLayoutEffect(() => {
    const lama = posisiAnimasiRef.current;
    posisiAnimasiRef.current = { fen, white: whiteVisual };
    if (lama.fen !== fen || lama.white !== whiteVisual) animasiLangkahRef.current.batalSemua();
  }, [fen, whiteVisual]);
  useEffect(() => {
    setCoronation((lama) => lama.choosing && lama.fen !== fen ? { choosing: false, movement: [] } : lama);
    setCoronationKeluar((lama) => lama && lama.fen !== fen ? null : lama);
  }, [fen]);
  useEffect(() => {
    if (!coronationKeluar) return undefined;
    const timer = setTimeout(() => setCoronationKeluar(null), 150);
    return () => clearTimeout(timer);
  }, [coronationKeluar]);
  const move = useMemo(() => props.move ?? [], [props.move]);
  const nextMove = useMemo(() => props.nextMove ?? [], [props.nextMove]);
  const squareSize = Math.round(boardSize / 8);
  const guideSize = squareSize / 4;
  const leftSize = guideSize / 4.5;
  const rightSize = guideSize / 2.5;
  /*
   * `fen` bisa undefined (belum ada partai) atau tidak sah (posisi dari PGN
   * rusak). `new Chess(fen)` melempar dan — karena Board dirender di jalur
   * utama halaman — melempar seluruh halaman Analisa ke layar putih.
   * Posisi awal dipakai sebagai cadangan agar papan tetap tampil.
   */
  // Posisi chess.js hanya berganti saat FEN berubah. Mempertahankannya juga
  // membuat cache langkah sah tetap berguna selama hover/seret di papan.
  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch (error) {
      if (!modeEditor) console.error("Gagal membaca posisi papan:", error);
      return new Chess();
    }
  }, [fen, modeEditor]);
  const board = props.editor?.petak ? Array.from({ length: 8 }, (_, baris) => Array.from({ length: 8 }, (_, kolom) => {
    const square = `${String.fromCharCode(97 + kolom)}${8 - baris}`;
    const piece = props.editor.petak[square];
    return piece ? { square, type: piece.toLowerCase(), color: piece === piece.toUpperCase() ? "w" : "b" } : null;
  })) : chess.board();
  if (!whiteVisual) flipBoard(board);
  const whiteMoving = !(chess.turn() === "w");
  const castleRookFrom = getCastleRookFromSquare(forward ? castle : nextCastle, forward ? whiteMoving : !whiteMoving);
  const castleRookTo = getCastleRookToSquare(forward ? castle : nextCastle, forward ? whiteMoving : !whiteMoving);
  /* `castleRookFrom`/`castleRookTo` objek BARU tiap render — memakainya
     sebagai dependensi `useMemo` membuat `castleRookMove` berganti identitas
     tiap render, dan efek animasi di bawah ikut berjalan ulang: luncuran
     di-cancel lalu dimulai lagi dari petak asal sehingga bidak "jalan 2x"
     setiap ada render di tengah luncuran (update state engine saat analisis,
     setDrag timer, dsb). Kuncinya pada nilai PRIMITIF (jenis rokade + sisi),
     bukan pada objek geometri. */
  const gerakanRokade = forward ? castle : nextCastle;
  const sisiRokade = forward ? whiteMoving : !whiteMoving;
  const castleRookMove = useMemo(() => {
    const from = getCastleRookFromSquare(gerakanRokade, sisiRokade);
    const to = getCastleRookToSquare(gerakanRokade, sisiRokade);
    return from && to ? [from, to] : KOSONG_TANPA_GESER;
  }, [gerakanRokade, sisiRokade]);
  const filteredHighlightStyle = filterHighlightStyle(HIGHLIGHT_COLORS);
  const highlightColor = highlightByRating ? filteredHighlightStyle[moveRating2]?.color || boardThemes[boardTheme].highlight : boardThemes[boardTheme].highlight;
  const highlightRating = filteredHighlightStyle[moveRating2]?.rating;
  // nextFen bisa kosong di langkah terakhir. Suara tetap bergantung pada
  // turunan primitif di bawah, bukan identitas objek Chess.
  const soundChessInstance = useMemo(() => {
    if (forward) return chess;
    try {
      return new Chess(nextFen);
    } catch (error) {
      console.error("Gagal membaca posisi untuk suara papan:", error);
      return chess;
    }
  }, [chess, forward, nextFen]);
  const soundCaptureInstance = forward ? capture : nextCapture;
  const soundCastleInstance = forward ? castle : nextCastle;
  // Orientasi hanya memproyeksikan geometri. Pemilih bunyi sendiri/lawan tetap
  // memakai sisi alami mode, sehingga override visual tidak mengubah partai.
  const selfTurn = !(soundChessInstance.turn() === "w" ? white : !white);
  useEffect(() => {
    if (modeEditor || drag.is) return;
    if (!drag.id) return;
    const selectedPiece = chess.get(drag.id);
    if (!selectedPiece) {
      setDrag({ is: false, id: "" });
      return;
    }
    if (selectedPiece.color !== chess.turn()) {
      setDrag({ is: false, id: "" });
      return;
    }
  }, [chess, drag.id, drag.is, modeEditor, setDrag]);
  useEffect(() => { if (modeEditor) setDrag({ is: false, id: "" }); }, [modeEditor, setDrag]);
  useEffect(() => {
    if (!props.fen) return;
    // Pratinjau/editor hanya menggambar posisi: tidak ada langkah yang dimainkan.
    if (props.pratinjau || modeEditor || !suaraAktif) {
      kunciSuaraRef.current = fen;
      return;
    }
    /* "Satu perubahan posisi = satu bunyi." Gerakannya cukup `fen`: semua
     * turunan di bawah (selfTurn, capture/castle, gameEnded)
     * berubah BERSAMAAN dengan fen saat transisi langkah. Kunci posisi
     * mencegah bunyi terulang ketika render lain mengubah turunan itu tanpa
     * ganti posisi — membalik orientasi papan (selfTurn ikut berubah),
     * menyalakan setelan bunyi, atau streaming evaluasi engine. Penanda
     * tetap dibuat walau bunyi sedang mati agar menyalakannya di posisi yang
     * sama tidak memutar suara langkah palsu. */
    if (kunciSuaraRef.current === fen) return;
    // The first position is painted on mount, not played by the user. Avoid
    // creating an AudioContext (or a fake move sound) before any gesture.
    const posisiPertama = kunciSuaraRef.current === null;
    kunciSuaraRef.current = fen;
    if (posisiPertama || !boardSoundsRef.current) return;
    const langkahSuara = {
      castle: soundCastleInstance,
      captured: soundCaptureInstance,
      san: forward ? props.sanLangkah : props.sanLangkahBerikut,
    };
    mainkanSuara(suaraLangkah(langkahSuara, soundChessInstance, {
      lawan: !selfTurn, akhir: forward && gameEnded && ["1-0", "0-1", "1/2-1/2"].includes(result2),
    }));
    // Kunci FEN memastikan paling banyak satu bunyi per perubahan posisi.
  }, [fen, boardSoundsRef, gameEnded, props.fen, props.pratinjau, modeEditor, suaraAktif, selfTurn, soundCaptureInstance, soundCastleInstance, soundChessInstance, forward, result2, props.sanLangkah, props.sanLangkahBerikut]);
  useLayoutEffect(() => {
    if (!animation || !animateMoves || !durasiAnimasiPapan(animationSpeed)) {
      // Animasi tidak aktif — transisi berikutnya (mis. kembali ke langkah ini
      // lewat navigasi) harus beranimasi lagi, jadi penanda dibersihkan.
      kunciAnimasiRef.current = null;
      animasiLangkahRef.current.batalSemua();
      return;
    }
    /* Satu transisi (posisi + arah + langkah) hanya boleh dianimasikan SEKALI.
     *
     * Efek ini dulu berjalan ulang setiap kali dependensi berganti identitas —
     * termasuk `castleRookMove` yang objeknya dibuat ulang tiap render — dan
     * `animateMove` selalu me-restart luncuran dari petak asal: saat engine
     * menyala, update state di tengah 300 ms luncuran membuat bidak kembali ke
     * petak asal lalu meluncur lagi ("bidak jalan 2x", tersisa artefak lapisan
     * `willChange`). Kunci transisi menjamin render ulang apa pun tidak pernah
     * memulai luncuran kedua untuk langkah yang sama. */
    function animateMove(element, move2, zIndex, forward2, white2, squareSize2) {
      if (move2.length === 0) return;
      // Web Animations API selalu ada di peramban modern, tapi bukan jaminan di
      // semua lingkungan (jsdom, webview lama). Tanpa penjagaan ini, navigasi
      // langkah akan melempar TypeError dan seluruh papan ikut runtuh.
      if (typeof element?.animate !== "function") return;
      const [from, to] = move2;
      const fromElementPosition = {
        bottom: squareSize2 * from.row,
        left: squareSize2 * from.col
      };
      const toElementPosition = {
        bottom: squareSize2 * to.row,
        left: squareSize2 * to.col
      };
      const distance = {
        x: (toElementPosition.left - fromElementPosition.left) * (white2 ? 1 : -1),
        y: (toElementPosition.bottom - fromElementPosition.bottom) * (white2 ? 1 : -1)
      };
      animasiLangkahRef.current.mulai(element,
        [
          { transform: `translate(${forward2 ? -distance.x : 0}px, ${forward2 ? distance.y : 0}px)` },
          { transform: `translate(${!forward2 ? distance.x : 0}px, ${!forward2 ? -distance.y : 0}px)` }
        ],
        { duration: durasiAnimasiPapan(animationSpeed), easing: GESER_ISEPIC.kurva, direction: forward2 ? "normal" : "reverse" },
        { zIndex }
      );
    }
    const gerakanAnimasi = forward ? move : nextMove;
    const kunci = `${fen}|${forward ? "f" : "b"}|${JSON.stringify(gerakanAnimasi)}`;
    if (kunciAnimasiRef.current === kunci) return;
    kunciAnimasiRef.current = kunci;
    if (pieceRef.current) animateMove(pieceRef.current, gerakanAnimasi, 60, forward, whiteVisual, squareSize);
    if (castleRookRef.current) animateMove(castleRookRef.current, castleRookMove, 50, forward, whiteVisual, squareSize);
  }, [move, animation, animateMoves, animationSpeed, castleRookMove, forward, nextMove, squareSize, whiteVisual, fen]);
  let newMaterialAdvantage = 0;
  useEffect(() => { setMaterialAdvantage(newMaterialAdvantage); }, [fen, newMaterialAdvantage, setMaterialAdvantage]);
  function startArrow(x, y, warna) {
    const rowNumber = Math.floor(y / squareSize);
    const colNumber = Math.floor(x / squareSize);
    const square2 = { col: whiteVisual ? colNumber : 7 - colNumber, row: whiteVisual ? rowNumber : 7 - rowNumber };
    currentArrowRef.current[0] = square2;
    warnaPanahRef.current = warna ?? null;
  }
  function endArrow(x, y) {
    const rowNumber = Math.floor(y / squareSize);
    const colNumber = Math.floor(x / squareSize);
    const square2 = { col: whiteVisual ? colNumber : 7 - colNumber, row: whiteVisual ? rowNumber : 7 - rowNumber };
    currentArrowRef.current[1] = square2;
    if (!currentArrowRef.current[0] || !currentArrowRef.current[1]) return;
    const panah = [...currentArrowRef.current];
    const satuPetak = JSON.stringify(panah[0]) === JSON.stringify(panah[1]);
    if (warnaPanahRef.current) panah.gaya = satuPetak ? warnaPanahRef.current.petak : warnaPanahRef.current.panah;
    if (!props.warnaTanda || [panah[0], panah[1]].every((p) => p.col >= 0 && p.col < 8 && p.row >= 0 && p.row < 8)) pushArrow(panah);
    currentArrowRef.current = [];
    warnaPanahRef.current = null;
  }
  /*
   * Kotak di bawah kursor (koordinat viewport), atau "" bila di luar papan.
   * Konvensi kolom/barisnya mengikuti `startArrow` di atas: `white` menentukan
   * papan dibaca dari a8 (putih di bawah) atau h1 (hitam di bawah).
   *
   * Dipakai `Piece` untuk membedakan "klik" dan "seret" lewat perbandingan
   * KOTAK, bukan jarak piksel — lihat komentar di `handlePieceDragStop`.
   */
  function kotakDariKursor(clientX, clientY) {
    const board = boardRef.current;
    if (!board) return "";
    const rect = board.getBoundingClientRect();
    if (!rect.width || !rect.height) return "";
    // Ukuran efektif 8 petak mempertahankan pembulatan squareSize Report.
    return titikKePetak(clientX, clientY, { left: rect.left, top: rect.top, width: squareSize * 8, height: squareSize * 8 }, whiteVisual ? "w" : "b") || "";
  }
  function filterHighlightStyle(highlightStyle) {
    const filteredHighlightStyle2 = {};
    for (const key in highlightStyle) {
      const rating = key;
      // `critical` tampil sebagai `best`, jadi saklar pengaturannya pun ikut
      // `best` — mematikan "best" tidak boleh menyisakan sorotan bintang.
      const saklar = rating === "critical" ? "best" : rating;
      if (usedRatings[saklar]) filteredHighlightStyle2[rating] = { color: HIGHLIGHT_COLORS[rating], rating };
    }
    return filteredHighlightStyle2;
  }
  function jalankanLangkah(from, to, animasi) {
    clearTimeout(dragTimerRef.current);
    dragTimerRef.current = setTimeout(() => setDrag({ is: false, id: "" }), 0);
    if (props.terkunci || modeEditor || analyzingMove || coronation.choosing) return false;
    const formattedFrom = formatSquare(from);
    const formattedTo = formatSquare(to);
    if (chess.get(from)?.type === PAWN && [0, 7].includes(formattedTo.row)) {
      // Auto-promosi (adopsi En Croissant): langsung menteri tanpa pemilih.
      if (autoPromote) {
        analyzeMove(fen, buatIntentLangkah(from, to, QUEEN), sacrifice ?? false, previousStaticEvals ?? [], animasi, bestMoveSan, kandidat ?? []);
      } else {
        setCoronationKeluar(null);
        setCoronation({ choosing: true, movement: [formattedFrom, formattedTo], fen, warna: chess.get(from)?.color, animasi });
      }
    } else {
      analyzeMove(fen, buatIntentLangkah(from, to), sacrifice ?? false, previousStaticEvals ?? [], animasi, bestMoveSan, kandidat ?? []);
    }
    return true;
  }
  function handleMovePiece(e, toSquare) {
    if (e.button !== 0 || !drag.id) return;
    jalankanLangkah(drag.id, toSquare, e.type === "mousedown");
  }
  function handleLepasSentuh(from, to) {
    // Pointer capture bypasses the legal-move overlay used by the mouse.
    // Validate against the CURRENT position before moving or promoting.
    if (props.pratinjau || props.terkunci || modeEditor || coronation.choosing || chess.get(from)?.color !== chess.turn() ||
        periksaIntentLangkah(chess, { from, to }).jenis === "ilegal") return false;
    return jalankanLangkah(from, to, false);
  }
  function cleanDrag(target) {
    if (target.dataset.dontcleandrag) return;
    setDrag({ id: "", is: false });
  }
  function handleMouseDown(e) {
    if (modeEditor) editorKlikRef.current = null;
    if (drag.is || coronation.choosing) return;
    if (!modeEditor) cleanDrag(e.target);
    if (e.button === 2) {
      e.preventDefault();
      const element = e.currentTarget;
      const elementRect = element.getBoundingClientRect();
      startArrow(e.clientX - elementRect.x, e.clientY - elementRect.y, props.warnaTanda?.(e));
    } else if (eraseArrowsOnClick) {
      // Klik kiri menghapus panah/coretan hanya bila sakelar aktif (adopsi EC).
      cleanArrows();
    }
  }
  function handleMouseUp(e) {
    if (drag.is) return;
    if (e.button === 2) {
      e.preventDefault();
      setAnimation(false);
      const element = e.currentTarget;
      const elementRect = element.getBoundingClientRect();
      endArrow(e.clientX - elementRect.x, e.clientY - elementRect.y);
    }
  }
  // Langkah sah hanya berubah saat kotak yang diseret atau posisinya berubah.
  const legalMoves = useMemo(() => {
    if (modeEditor || !drag.id || coronation.choosing) return [];
    return chess.moves({ square: drag.id, verbose: true }).map((move2) => move2.to);
  }, [drag.id, chess, coronation.choosing, modeEditor]);

  function klikEditor(id, sebelumnya = drag.id) {
    if (props.editor.bidak) {
      props.editor.onLetak(id, props.editor.bidak);
      setDrag({ is: false, id: "" });
    } else if (sebelumnya && sebelumnya !== id) {
      props.editor.onPindah(sebelumnya, id);
      setDrag({ is: false, id: "" });
    } else {
      setDrag({ is: false, id: sebelumnya === id || !props.editor.petak[id] ? "" : id });
    }
  }

  function klikBidakEditor(id, sebelumnya) {
    editorKlikRef.current = id;
    klikEditor(id, sebelumnya);
  }

  function aktifkanKotak(id) {
    if (modeEditor) { klikEditor(id); return; }
    if (props.pratinjau || props.terkunci || analyzingMove || drag.is || coronation.choosing) return;
    const aksi = aksiPilihan({ terpilih: drag.id, petak: id, tujuan: legalMoves.includes(id), dapatDipilih: chess.get(id)?.color === chess.turn() });
    if (aksi === "batal") {
      setDrag({ is: false, id: "" });
    } else if (aksi === "tujuan") {
      jalankanLangkah(drag.id, id, true);
    } else if (aksi === "pilih") {
      cleanArrows();
      setPlaying(false);
      setDrag({ is: false, id });
    } else {
      if (aksi === "lain") props.onLangkahIlegal?.();
      setDrag({ is: false, id: "" });
    }
  }

  function tekanKotak(e, id) {
    if (modeEditor && (e.key === "Delete" || e.key === "Backspace")) {
      e.preventDefault(); e.stopPropagation(); props.editor.onPindah(id, null); setDrag({ is: false, id: "" }); return;
    }
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key) || (props.dataPetak && ["Home", "End"].includes(e.key))) {
      e.preventDefault();
      e.stopPropagation();
      const tujuan = petakKeyboard(id, whiteVisual ? "w" : "b", e.key, { homeEnd: !!props.dataPetak });
      if (tujuan) boardRef.current?.querySelector(`[data-square="${tujuan}"]`)?.focus();
      return;
    }
    if (e.key === "Escape" && drag.id) {
      e.preventDefault();
      e.stopPropagation();
      setDrag({ is: false, id: "" });
      return;
    }
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    e.stopPropagation();
    aktifkanKotak(id);
  }

  const boardColors = [boardThemes[boardTheme].white, boardThemes[boardTheme].black];
  const promosiAktif = coronation.choosing && coronation.fen === fen;
  const asalPromosi = promosiAktif ? deformatSquare(coronation.movement[0]) : null;
  const tujuanPromosi = promosiAktif ? deformatSquare(coronation.movement[1]) : null;
  const pionPromosi = asalPromosi ? chess.get(asalPromosi) : null;
  const adaptedCoronationSquare = promosiAktif ? adaptSquare(coronation.movement[0]) : null;
  return <PapanVisual ref={boardRef} role="group" aria-label={t("analisa.papanKeyboard.nama")} aria-describedby={idPetunjuk} onContextMenu={(e) => e.preventDefault()} onPointerDownCapture={() => { if (modeEditor) editorKlikRef.current = null; }} onMouseDown={handleMouseDown} onMouseUp={handleMouseUp} onWheel={props.onWheel} className="grid w-fit h-fit relative select-none" style={{ gridTemplateColumns: `repeat(8, ${squareSize}px)`, pointerEvents: drag.is ? "none" : "unset" }}
    sebelum={<span id={idPetunjuk} className="sr-only">{t("analisa.papanKeyboard.petunjuk")}</span>}
    petak={(() => {
    const squares = [];
    for (const { petak: squareId, kolom, baris } of daftarGridPapan(whiteVisual ? "w" : "b")) {
        const rowNumber = whiteVisual ? baris : 7 - baris;
        const columnNumber = whiteVisual ? kolom : 7 - kolom;
        const square2 = board[baris][kolom];
        const terang = petakTerang(kolom, baris);
        const bgColor = boardColors[terang ? 0 : 1];
        const guideColor = boardColors[terang ? 1 : 0];
        // Koordinat papan (adopsi En Croissant: no/edge/all). "edge" adalah
        // perilaku Maestro semula — file di baris terbawah, rank di kolom
        // terluar; "all" melabeli tiap petak; "no" menyembunyikan keduanya.
        let squareNumGuide, squareLetterGuide;
        const tampilFile = coordinates === "all" || (coordinates === "edge" && rowNumber === (whiteVisual ? 7 : 0));
        const tampilRank = coordinates === "all" || (coordinates === "edge" && columnNumber === (whiteVisual ? 0 : 7));
        if (tampilFile) {
          squareLetterGuide = <span aria-hidden="true" style={{ right: rightSize, color: guideColor }} className={`absolute bottom-0`}>{squareId[0]}</span>;
        }
        if (tampilRank) {
          squareNumGuide = <span aria-hidden="true" style={{ left: leftSize, color: guideColor }} className={`absolute top-0`}>{squareId[1]}</span>;
        }
        let rounded = "";
        if (rowNumber === 0 && columnNumber === 0) rounded = whiteVisual ? "rounded-tl-borderRoundness" : "rounded-br-borderRoundness";
        if (rowNumber === 7 && columnNumber === 0) rounded = whiteVisual ? "rounded-bl-borderRoundness" : "rounded-tr-borderRoundness";
        if (rowNumber === 0 && columnNumber === 7) rounded = whiteVisual ? "rounded-tr-borderRoundness" : "rounded-bl-borderRoundness";
        if (rowNumber === 7 && columnNumber === 7) rounded = whiteVisual ? "rounded-br-borderRoundness" : "rounded-tl-borderRoundness";
        const iconTranslateX = (whiteVisual ? columnNumber === 7 : columnNumber === 0) ? -5 : 35;
        const iconTranslateY = (whiteVisual ? rowNumber === 0 : rowNumber === 7) ? 5 : -35;
        const iconSize = squareSize / 2.4;
        const sorot = PapanVisual.sorotReport({
          langkah: move, tampil: moveHighlight, adaptasi: adaptSquare, kolom: columnNumber, baris: rowNumber,
          dipilih: squareId === drag.id,
          promosi: coronation.choosing && adaptedCoronationSquare?.col === columnNumber && adaptedCoronationSquare?.row === rowNumber,
          warnaLangkah: highlightColor, warnaPilihan: boardThemes[boardTheme].highlight, rounded,
        });
        const highlighted = sorot.elemen;
        const highlightedIcon = sorot.tujuan ? (highlightRating ? <RatingSVG className="absolute top-0 right-0 z-[80] pointer-events-none" style={{ transform: `translateX(${iconTranslateX}%) translateY(${iconTranslateY}%)` }} size={iconSize} rating={highlightRating} /> : "") : undefined;
        let resultIcon;
        if (gameEnded) {
          if (square2?.type === KING) {
            if (result2 === "1/2-1/2") {
              resultIcon = <ResultSVG className="absolute top-0 right-0 z-[60]" style={{ transform: `translateX(${iconTranslateX}%) translateY(${iconTranslateY}%)` }} size={iconSize} result="draw" />;
            } else {
              if (square2.color === WHITE) {
                if (result2 === "1-0") resultIcon = <ResultSVG className="absolute top-0 right-0 z-[60]" style={{ transform: `translateX(${iconTranslateX}%) translateY(${iconTranslateY}%)` }} size={iconSize} result="victory" />;
                else if (result2 === "0-1") resultIcon = <ResultSVG className="absolute top-0 right-0 z-[60]" style={{ transform: `translateX(${iconTranslateX}%) translateY(${iconTranslateY}%) rotate(-90deg)` }} size={iconSize} result="defeat" />;
              } else {
                if (result2 === "0-1") resultIcon = <ResultSVG className="absolute top-0 right-0 z-[60]" style={{ transform: `translateX(${iconTranslateX}%) translateY(${iconTranslateY}%)` }} size={iconSize} result="victory" />;
                else if (result2 === "1-0") resultIcon = <ResultSVG className="absolute top-0 right-0 z-[60]" style={{ transform: `translateX(${iconTranslateX}%) translateY(${iconTranslateY}%) rotate(-90deg)` }} size={iconSize} result="defeat" />;
              }
            }
          }
        }
        const toAnimateSquare = forward ? move[1] : nextMove[0];
        const adaptedToAnimateSquare = toAnimateSquare ? adaptSquare(toAnimateSquare) : { col: NaN, row: NaN };
        const moved = adaptedToAnimateSquare.col === columnNumber && adaptedToAnimateSquare.row === rowNumber;
        const isCastleRook = forward ? castleRookTo?.col === columnNumber && castleRookTo?.row === rowNumber : castleRookFrom?.col === columnNumber && castleRookFrom?.row === rowNumber;
        const bidakTampilan = squareId === asalPromosi ? null : squareId === tujuanPromosi ? pionPromosi : square2;
        const pieceColor = bidakTampilan?.color;
        const pieceType = bidakTampilan?.type;
        let piece;
        if (pieceColor && pieceType) {
          piece = <Piece
            controller={controllerInteraksi}
            fen={fen}
            white={whiteVisual}
            setPlaying={setPlaying}
            squareSize={squareSize}
            drag={drag}
            setDrag={setDrag}
            id={squareId}
            pieceRef={pieceRef}
            moved={moved}
            isCastleRook={isCastleRook}
            castleRookRef={castleRookRef}
            pieceColor={pieceColor}
            pieceSymbol={pieceType}
            pieceSet={pieceSet}
            boardRef={boardRef}
            bolehSeret={!props.pratinjau && !promosiAktif && (modeEditor || !props.terkunci && pieceColor === chess.turn())}
            kotakDariKursor={kotakDariKursor}
            onLepasSentuh={handleLepasSentuh}
            cleanArrows={cleanArrows}
            eraseArrowsOnClick={eraseArrowsOnClick}
            onEditorKlik={modeEditor ? klikBidakEditor : undefined}
            onEditorPindah={modeEditor ? props.editor.onPindah : undefined}
            dataBidak={props.dataPetak}
            isCoronating={false}
          />;
        }
        /* Cincin penanda kotak tujuan saat menyeret.
           Dua cacat upstream diperbaiki di sini:
           1. `opacity: "100"` bukan nilai CSS yang sah (opacity 0..1), jadi
              deklarasi inline-nya dibuang peramban dan cincin tidak pernah
              muncul — kelas `opacity-0` yang menang. Nilainya kini 1.
           2. `border-opacity-65` sudah dihapus di Tailwind v4 (diperiksa
              dengan compiler Tailwind 4.3.3 milik repo: kelas itu tidak
              menghasilkan CSS apa pun) — diganti modifier `border-white/65`. */
        const hoverDragSquare = <div style={{ display: drag.is ? "" : "none", opacity: hoverDrag === squareId ? 1 : "", borderWidth: squareSize * 0.05 }} onMouseEnter={() => setHoverDrag(squareId)} onMouseLeave={() => setHoverDrag("")} className={`absolute top-0 z-[30] left-0 w-full h-full opacity-0 block border-white/65 pointer-events-auto ${rounded}`} />;
        const legalMove = legalMoves.includes(squareId) ? piece ? <div onMouseEnter={() => setHoverDrag(squareId)} onMouseLeave={() => setHoverDrag("")} onMouseDown={(e) => handleMovePiece(e, squareId)} onMouseUp={(e) => handleMovePiece(e, squareId)} className="absolute w-full h-full z-[40] top-0 left-0 cursor-grab pointer-events-auto"><div style={{ borderWidth: squareSize * 0.12 }} className="border-black opacity-[15%] w-full h-full rounded-full" /></div> : <div onMouseEnter={() => setHoverDrag(squareId)} onMouseLeave={() => setHoverDrag("")} onMouseDown={(e) => handleMovePiece(e, squareId)} onMouseUp={(e) => handleMovePiece(e, squareId)} style={{ opacity: showLegalMoves ? "" : 0 }} className="absolute w-full h-full z-[40] top-0 left-0 flex justify-center items-center pointer-events-auto"><div className="bg-black opacity-[15%] w-[30%] h-[30%] rounded-full" /></div> : null;
        const isiKotak = pieceColor && pieceType
          ? `${t(`analisa.papanKeyboard.${pieceColor === WHITE ? "putih" : "hitam"}`)} ${t(`analisa.papanKeyboard.${pieceType}`)}`
          : t("analisa.papanKeyboard.kosong");
        // The visible rank/file guides are part of the control's visible
        // label, including the two guides sharing a corner square.
        const koordinatTepi = [squareNumGuide ? squareId[1] : "", squareLetterGuide ? squareId[0] : ""].filter(Boolean).join("");
        const labelKotak = [koordinatTepi, squareId, isiKotak, drag.id === squareId ? t("analisa.papanKeyboard.terpilih") : "", legalMoves.includes(squareId) ? t("analisa.papanKeyboard.tujuan") : ""].filter(Boolean).join(", ");
        squares.push(PapanVisual.petak("div", {
          "data-square": squareId, "data-petak": props.dataPetak ? squareId : undefined, key: squareId, role: "button", "aria-label": labelKotak,
          "aria-disabled": props.pratinjau || undefined, tabIndex: !props.pratinjau && kotakFokus === squareId ? 0 : -1,
          onFocus: () => setKotakFokus(squareId), onKeyDown: (e) => tekanKotak(e, squareId),
          onClick: (e) => {
            if (e.detail === 0 && e.target === e.currentTarget) aktifkanKotak(squareId);
            else if (modeEditor && e.detail > 0) {
              if (editorKlikRef.current === squareId) { editorKlikRef.current = null; return; }
              if (!e.target.closest?.("[data-dontcleandrag]")) klikEditor(squareId);
            }
          },
          style: { height: squareSize + "px", width: squareSize + "px", fontSize: guideSize, backgroundColor: bgColor },
          className: `font-bold relative focus-visible:z-[80] focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-blue-700 ${rounded}`,
        }, squareNumGuide, squareLetterGuide, piece, highlighted, resultIcon ? null : highlightedIcon, resultIcon, hoverDragSquare, legalMove));
        if (square2) {
          if (square2?.color === WHITE) {
            newMaterialAdvantage += PIECES_VALUES[square2.type];
          } else {
            newMaterialAdvantage -= PIECES_VALUES[square2.type];
          }
        }
    }
    return squares;
  })()}
    sesudah={<>
            {PapanVisual.panahReport({
              tampil: showArrows, rating: highlightRating, sesudah: arrowAfterMove, terbaik: bestMove,
              terbaikSebelum: previousBestMove, panah: arrows, adaptasi: adaptSquare, squareSize, white: whiteVisual, komponen: Arrow,
            })}
            {(() => {
    const pilihan = promosiAktif ? coronation : coronationKeluar;
    if (!pilihan) return;
    const from = deformatSquare(pilihan.movement[0]);
    const to = deformatSquare(pilihan.movement[1]);
    function tutup() {
      setCoronationKeluar(pilihan);
      setCoronation({ choosing: false, movement: [] });
    }
    function coronate(piece) {
      tutup();
      analyzeMove(fen, buatIntentLangkah(from, to, piece), sacrifice ?? false, previousStaticEvals ?? [], pilihan.animasi ?? false, bestMoveSan, kandidat ?? []);
    }
    return <Coronation white={whiteVisual} tujuan={to} coroningWhite={pilihan.warna === WHITE} t={t} aktif={promosiAktif} clearCoronation={tutup} coronate={coronate} pieceSet={pieceSet} />;
  })()}
    </>} />;
}
const BoardMemo = memo(Board);

// Hanya pengaturan yang memengaruhi papan diteruskan ke pohon 64 petak.
// Perubahan ConfigContext lain (misalnya menu terbuka) berhenti di sini.
function BoardDenganConfig(props) {
  const config = useContext(ConfigContext);
  const boardSounds = config.boardSounds[0];
  const boardSoundsRef = useRef(boardSounds);
  // Suara hanya dibaca saat posisi berubah; sakelarnya sendiri tidak perlu
  // membangun ulang 64 petak. Sinkron sebelum efek suara berikutnya berjalan.
  useLayoutEffect(() => { boardSoundsRef.current = boardSounds; aturSuaraAktif(boardSounds); }, [boardSounds]);
  // Master volume pengguna ("1 pintu") diterapkan ke seluruh suara papan.
  // Disinkron di papan; Game juga menjaga preferensi saat kerangka pemuatan tampil.
  const volume = config.volume?.[0] ?? 100;
  useLayoutEffect(() => { aturVolumePengguna(volume / 100); }, [volume]);
  // Koleksi suara aktif ("1 pintu") disinkron di tempat yang sama dengan
  // volume. Game juga menjaganya saat papan diganti kerangka pemuatan.
  const koleksiSuara = config.soundCollection?.[0] ?? "standard";
  useLayoutEffect(() => { aturKoleksiPengguna(koleksiSuara); }, [koleksiSuara]);
  const fallbackOrientasi = props.orientasiVisual ?? (props.white ? "w" : "b");
  const orientasiVisual = orientasiEfektif(config.boardOrientation?.[0], fallbackOrientasi);
  return <BoardMemo
    {...props}
    orientasiVisual={orientasiVisual}
    boardTheme={config.boardTheme[0]}
    pieceSet={config.pieceSet?.[0] ?? "cburnett"}
    usedRatings={config.usedRatings[0]}
    highlightByRating={config.highlightByRating[0]}
    showArrows={config.showArrows[0]}
    arrowAfterMove={config.arrowAfterMove[0]}
    showLegalMoves={config.showLegalMoves[0]}
    animateMoves={config.animateMoves[0]}
    coordinates={config.coordinates?.[0] ?? "edge"}
    moveHighlight={config.moveHighlight?.[0] ?? true}
    autoPromote={config.autoPromote?.[0] ?? false}
    eraseArrowsOnClick={config.eraseArrowsOnClick?.[0] ?? true}
    animationSpeed={config.animationSpeed?.[0] ?? "normal"}
    boardSoundsRef={boardSoundsRef}
  />;
}

export { Arrow };
export default memo(BoardDenganConfig);
