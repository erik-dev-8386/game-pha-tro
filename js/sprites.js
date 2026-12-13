(function attachSpritesModule(global) {
  "use strict";

  const MucGame = (global.MucGame = global.MucGame || {});

  const GIRL_NAME_HINTS = new Set([
    "anh", "chi", "an", "ha", "linh", "ngoc", "thao", "diep", "trang",
    "vy", "nhi", "my", "huong", "lan", "mai", "phuong", "quynh", "huyen",
    "tram", "han", "yen", "thu", "chau", "nhu", "tien", "trinh", "nga",
  ]);

  const HAIR_PALETTES = [
    { base: "#1c1917", shine: "#57534e" },
    { base: "#271d18", shine: "#6b4f3f" },
    { base: "#1e293b", shine: "#64748b" },
    { base: "#312119", shine: "#785848" },
  ];

  const RECESS_LINES = [
    "Ê tối qua làm bài tập chưa?!",
    "Cho tui chép ké câu 3 đi!!",
    "Ra chơi đá cầu không tụi bay?",
    "Đứa nào có bánh tráng trộn hông?",
    "Hôm nay cô có kiểm tra bài cũ hông ta?",
    "Kìa nhìn con Mực ngủ ngon chưa kìa!",
    "Suỵt... nói nhỏ kẻo Mực dậy nha!",
    "Sắp hết giờ ra chơi rồi đó!",
    "Tí nữa nhớ nhắc bài cho tui với nha!",
    "Lớp trưởng ơi điểm danh đủ chưa?",
  ];

  const TIPTOE_LINES = [
    "Tui vô hình, tui là cái bàn...",
    "Cầu trời Mực bắt đứa bên cạnh!",
    "Nín thở 5 giây, Mực không thấy đâu!",
    "Hôm nay chưa thuộc bài huhu...",
    "Suỵt! Đứa nào thở mạnh là toang!",
    "Xin đừng nhìn về phía em...",
  ];

  const PANIC_LINES = [
    "Dạ không phải em, đứa kế bên đạp gà!",
    "Toang thật rồi thầy/cô ơi!!",
    "Tất cả tại con gà cao su!!",
    "Ơ... sao Mực nhìn mỗi em thế?!",
    "Chết rồi, em chưa ôn bài!!",
    "Dạ... không phải em đâu ạ!",
  ];

  const CHASE_LINES = [
    "Cứu em với lớp trưởng ơi!!",
    "Chạy nhanh không mất sổ đầu bài!!",
    "Chân ngắn chạy không kịp rồi!!",
    "Tha cho em, em hứa chép bài đủ!!",
    "Đừng cắn em mà Mực ơi!!",
    "Áaaa! Bạn bên cạnh chạy chậm kìa!",
  ];

  const CAUGHT_BUBBLES = [
    "Thôi xong... lên bảng thật rồi!",
    "Cả lớp nhớ vỗ tay cổ vũ tui nha!",
    "Ơ... số phận đã an bài!",
    "Mực ơi sao lại chọn đúng tui?!",
  ];

  const STUMBLE_LINES = [
    "Ối! Tuột mất chiếc dép rồi!!",
    "Chân ngắn chạy hết nổi rồi!!",
    "Đợi tui với tụi bay ơi!!",
    "Hụt hơi rồi... đừng đuổi nữa Mực ơi!!",
  ];

  const TEASE_LINES = [
    "Suỵt... coi tui chọc nhẹ Mực nè!",
    "Để tui tới sờ tai Mực cái coi!",
    "Thách cả lớp dám tới gần như tui!",
    "Rón rén thôi... đừng nhìn con vịt nha!",
  ];

  const WATCH_TEASE_LINES = [
    "Ê đừng chọc nữa!! Mực tỉnh bây giờ!!",
    "Coi chừng đạp trúng con vịt vàng kìa!!",
    "Quay lại mau lên tụi bay ơi!!",
    "Nín thở! Nó sắp đụng vào Mực rồi kìa!!",
  ];

  const SQUEAK_PANIC_LINES = [
    "ỐI!! Lỡ đạp trúng con vịt rồi!!",
    "Áaaa! Con vịt kêu to quá rồi!!",
    "Chết rồi... lỡ chọc Mực tỉnh rồi!!",
  ];

  const PRANK_LINES = {
    feather: {
      approach: "Hehe... cù léc mũi Mực cái coi!",
      mid: "Ơ mũi nó giật giật rồi kìa hihi!",
      climax: "Ối!! Mực sắp hắt xì rồi—CHẠY!!",
      watch: "Đừng cù nữa, nó hắt xì bay giờ đó!!",
    },
    balloon: {
      approach: "Suỵt... buộc bóng bay sau đuôi Mực nè!",
      mid: "Cẩn thận đừng để chạm móng vuốt nha!!",
      climax: "BÙM!! TOANG RỒI TỤI BAY ƠI!!",
      watch: "Bóng căng lắm rồi, coi chừng nổ đó!!",
    },
    bone: {
      approach: "Ê Mực ơi... ngửi thấy mùi xương hông?",
      mid: "Haha nó đang ngủ mơ nhóp nhép kìa!",
      climax: "Á! Giật xương lẹ không nó táp mất tay!!",
      watch: "Nó sắp mở mắt táp khúc xương rồi kìa!!",
    },
    duck: {
      approach: "Suỵt... coi tui lén trêu Mực nè!",
      mid: "Nhẹ chân thôi... sát bên con vịt rồi!",
      climax: "ỐI!! Lỡ đạp trúng con vịt rồi!!",
      watch: "Coi chừng đạp trúng con vịt vàng kìa!!",
    },
  };

  const SOCCER_LINES = [
    "Chuyền banh qua đây lẹ!!",
    "Sút nhẹ thôi kẻo trúng Mực nha!",
    "Để tui sút quả xoáy nè!!",
    "Bắt lấy nè bạn ơi!!",
  ];

  const JUMPROPE_LINES = [
    "Một, hai, ba... quay đều tay lên!!",
    "Nhảy cao lên kẻo vướng dây đó!",
    "Tới lượt tui nhảy vô nè!!",
    "Nhanh nữa lên tụi bay ơi!!",
  ];

  const OANQUAN_LINES = [
    "Ăn quan nè!! Tới lượt tui!!",
    "Ê hông chơi ăn gian sỏi nha!!",
    "Còn 2 ô dân nữa là thắng rồi!",
    "Ô này nhiều sỏi quá trời luôn!!",
  ];

  const BADMINTON_LINES = [
    "Đỡ cầu nè!! Cao lên!!",
    "Chuẩn bị tui đập cầu xoáy nè!",
    "Bay qua lưới rồi, đánh tiếp đi!!",
    "Coi chừng bay qua chỗ Mực nha!",
  ];

  const DACAU_LINES = [
    "Đá vòng cầu qua đây lẹ!!",
    "Tâng 10 cái liên tiếp luôn nè!",
    "Bắt cầu bằng má trong nè bạn ơi!",
    "Úi cao quá, đỡ phụ tui với!!",
  ];

  const ACCIDENT_LINES = {
    soccer: {
      buildup: "Chuyền qua đây... ĐỂ TUI SÚT!!",
      impact: "ỐI!! SÚT LỆCH TRÚNG ĐẦU MỰC RỒI!!",
      witness: "Toang rồi... sút trúng chú Mực rồi!!",
    },
    badminton: {
      buildup: "Cầu cao kìa... ĐẬP MẠNH NÈ!!",
      impact: "ỐI!! ĐẬP CẦU TRÚNG MŨI MỰC RỒI!!",
      witness: "Trời ơi, đập cầu bay thẳng vô Mực luôn!!",
    },
    dacau: {
      buildup: "Đá cầu qua đây... VỚT MẠNH!!",
      impact: "Á!! ĐÁ CẦU VĂNG TRÚNG TAI MỰC RỒI!!",
      witness: "Chết dở, trái cầu bay thẳng vô Mực kìa!!",
    },
    jumprope: {
      buildup: "Quay nhanh lên nữa coi... HỐP!!",
      impact: "Á!! NHẢY TRÚNG ĐUÔI MỰC RỒI!!",
      witness: "Trời ơi, nhảy đè lên đuôi Mực luôn!!",
    },
    oanquan: {
      buildup: "Của tui!! Búng mạnh ăn quan nè!!",
      impact: "ỐI!! BÚNG SỎI BAY TRÚNG MŨI MỰC RỒI!!",
      witness: "Chơi ô ăn quan sao văng đá vô Mực thế?!",
    },
    duck: {
      buildup: "Đá nhẹ qua đây... Ối trượt chân!!",
      impact: "CHÍP!! LỠ ĐẠP BẸP CON VỊT RỒI!!",
      witness: "Thôi xong... đạp trúng con vịt của Mực rồi!!",
    },
  };

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function stripVietnameseTones(text) {
    return text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase();
  }

  /**
   * Infers deterministic visual traits (gender style, hairstyle, glasses, ribbon) from name.
   */
  function getStudentTraits(name) {
    const clean = stripVietnameseTones(name.trim());
    const parts = clean.split(/\s+/);
    const lastWord = parts[parts.length - 1] || "";
    const hash = hashString(clean);

    const isGirl =
      GIRL_NAME_HINTS.has(lastWord) ||
      clean.includes("thi ") ||
      (!clean.includes("van ") && !clean.includes("duc ") && !clean.includes("minh ") && hash % 5 === 0);

    const hasGlasses = hash % 3 === 0;
    const hair = HAIR_PALETTES[hash % HAIR_PALETTES.length];
    const hairVariant = hash % 2; // 0 or 1 for each gender
    const hasRedBow = isGirl;

    return { isGirl, hasGlasses, hair, hairVariant, hasRedBow };
  }

  /**
   * Builds a rich, expressive anime-chibi Vietnamese student SVG (ears, hair shine,
   * shaded red scarf & pleats, open fingers, plus chatting/crouching/panic/running layers).
   */
  function createStudentSvg(name) {
    const { isGirl, hasGlasses, hair, hairVariant, hasRedBow } = getStudentTraits(name);
    const outline = "#241814";
    const skin = "#ffe0c4";
    const skinShade = "#f5bfa0";

    // Back hair + cute ponytails/bobs
    let backHair = "";
    if (isGirl && hairVariant === 0) {
      // Side ponytail with flowing locks (like Hà An!)
      backHair = `
        <path d="M 30 48 Q 14 54 18 76 Q 27 80 35 66 Z" fill="${hair.base}" stroke="${outline}" stroke-width="2.5" stroke-linejoin="round"/>
        <ellipse cx="60" cy="46" rx="31" ry="27" fill="${hair.base}" stroke="${outline}" stroke-width="2.8"/>`;
    } else if (isGirl) {
      // Twin-tails
      backHair = `
        <path d="M 28 45 Q 13 55 19 78 Q 29 77 35 61 Z" fill="${hair.base}" stroke="${outline}" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M 92 45 Q 107 55 101 78 Q 91 77 85 61 Z" fill="${hair.base}" stroke="${outline}" stroke-width="2.5" stroke-linejoin="round"/>
        <ellipse cx="60" cy="46" rx="31" ry="27" fill="${hair.base}" stroke="${outline}" stroke-width="2.8"/>`;
    } else {
      backHair = `<ellipse cx="60" cy="43" rx="30" ry="25" fill="${hair.base}" stroke="${outline}" stroke-width="2.8"/>`;
    }

    const frontBangs = isGirl
      ? `<path d="M 31 48 Q 34 21 60 21 Q 86 21 89 48 Q 78 39 71 46 Q 60 36 49 46 Q 42 39 31 48 Z" fill="${hair.base}" stroke="${outline}" stroke-width="2.6" stroke-linejoin="round"/>
         <path d="M 41 36 Q 48 31 54 36 Q 60 31 66 36 Q 73 31 79 36" fill="none" stroke="${hair.shine}" stroke-width="2.4" stroke-linecap="round" opacity="0.85"/>`
      : hairVariant === 0
        ? `<path d="M 31 49 Q 33 19 60 20 Q 87 19 89 49 Q 81 36 74 47 Q 65 33 58 46 Q 49 34 42 46 Q 36 39 31 49 Z" fill="${hair.base}" stroke="${outline}" stroke-width="2.6" stroke-linejoin="round"/>
           <path d="M 42 34 Q 50 28 58 34 Q 67 28 76 34" fill="none" stroke="${hair.shine}" stroke-width="2.3" stroke-linecap="round" opacity="0.85"/>`
        : `<path d="M 31 48 Q 34 20 60 20 Q 86 20 89 48 Q 76 35 63 44 Q 49 35 31 48 Z" fill="${hair.base}" stroke="${outline}" stroke-width="2.6" stroke-linejoin="round"/>
           <path d="M 43 34 Q 54 27 65 34 Q 72 30 78 34" fill="none" stroke="${hair.shine}" stroke-width="2.3" stroke-linecap="round" opacity="0.85"/>`;

    const bowSvg = hasRedBow
      ? hairVariant === 0
        ? `<g transform="translate(31, 51) rotate(-25)">
             <path d="M -2 0 L -11 -6 L -9 6 Z" fill="#ef4444" stroke="${outline}" stroke-width="2" stroke-linejoin="round"/>
             <path d="M 2 0 L 11 -6 L 9 6 Z" fill="#ef4444" stroke="${outline}" stroke-width="2" stroke-linejoin="round"/>
             <circle cx="0" cy="0" r="3.2" fill="#fda4af" stroke="${outline}" stroke-width="1.8"/>
           </g>`
        : `<g transform="translate(83, 27) rotate(18)">
             <path d="M -2 0 L -10 -5 L -8 5 Z" fill="#ef4444" stroke="${outline}" stroke-width="2" stroke-linejoin="round"/>
             <path d="M 2 0 L 10 -5 L 8 5 Z" fill="#ef4444" stroke="${outline}" stroke-width="2" stroke-linejoin="round"/>
             <circle cx="0" cy="0" r="3" fill="#fda4af" stroke="${outline}" stroke-width="1.8"/>
           </g>`
      : "";

    const lowerUniform = isGirl
      ? `<path d="M 40 100 L 80 100 L 90 123 L 30 123 Z" fill="#1e3a5f" stroke="${outline}" stroke-width="2.6" stroke-linejoin="round"/>
         <path d="M 42 100 L 80 100 L 90 123 L 76 123 Z" fill="#172554" opacity="0.45"/>
         <line x1="47" y1="103" x2="42" y2="123" stroke="#0f172a" stroke-width="1.8"/>
         <line x1="60" y1="103" x2="60" y2="123" stroke="#0f172a" stroke-width="1.8"/>
         <line x1="73" y1="103" x2="78" y2="123" stroke="#0f172a" stroke-width="1.8"/>`
      : `<path d="M 40 100 L 80 100 L 84 123 L 64 123 L 60 112 L 56 123 L 36 123 Z" fill="#1e3a5f" stroke="${outline}" stroke-width="2.6" stroke-linejoin="round"/>
         <path d="M 60 112 L 64 123 L 84 123 L 80 100 L 66 100 Z" fill="#172554" opacity="0.35"/>`;

    const lowerRunning = isGirl
      ? `<path d="M 45 100 L 72 100 L 80 120 Q 56 125 33 119 Z" fill="#1e3a5f" stroke="${outline}" stroke-width="2.6" stroke-linejoin="round"/>
         <path d="M 45 100 L 58 100 L 49 121 Q 40 121 33 119 Z" fill="#172554" opacity="0.45"/>
         <line x1="51" y1="103" x2="43" y2="120" stroke="#0f172a" stroke-width="1.7"/>
         <line x1="63" y1="103" x2="64" y2="121" stroke="#0f172a" stroke-width="1.7"/>`
      : `<path d="M 45 100 L 72 100 L 75 121 L 58 121 L 55 113 L 51 121 L 39 120 Z" fill="#1e3a5f" stroke="${outline}" stroke-width="2.6" stroke-linejoin="round"/>
         <path d="M 45 100 L 56 100 L 51 121 L 39 120 Z" fill="#172554" opacity="0.35"/>`;

    const glassesSvg = hasGlasses
      ? `<g class="chibi-glasses" fill="rgba(224, 242, 254, 0.28)" stroke="#1e293b" stroke-width="2.3">
           <circle cx="48" cy="59" r="9.5"/>
           <circle cx="72" cy="59" r="9.5"/>
           <line x1="57.5" y1="59" x2="62.5" y2="59"/>
         </g>`
      : "";

    return `
      <svg viewBox="0 0 120 148" class="chibi-svg" xmlns="http://www.w3.org/2000/svg">
        <!-- Soft Ground Shadow -->
        <ellipse class="chibi-shadow" cx="60" cy="140" rx="28" ry="6.5" fill="rgba(0,0,0,0.22)" />

        <!-- Foot Dust Puffs (visible while sprinting!) -->
        <g class="run-dust">
          <circle class="dust-p1" cx="24" cy="135" r="7" fill="#f1f5f9" opacity="0.85"/>
          <circle class="dust-p2" cx="12" cy="130" r="5" fill="#e2e8f0" opacity="0.74"/>
          <circle class="dust-p3" cx="30" cy="138" r="4.5" fill="#f8fafc" opacity="0.7"/>
        </g>

        <!-- Standing Legs & Sandals -->
        <g class="legs-standing">
          <rect x="44" y="119" width="9" height="16" rx="4" fill="${skin}" stroke="${outline}" stroke-width="2.3"/>
          <rect x="67" y="119" width="9" height="16" rx="4" fill="${skin}" stroke="${outline}" stroke-width="2.3"/>
          <ellipse cx="47" cy="136" rx="9.5" ry="4.5" fill="#334155" stroke="${outline}" stroke-width="2.2"/>
          <ellipse cx="73" cy="136" rx="9.5" ry="4.5" fill="#334155" stroke="${outline}" stroke-width="2.2"/>
        </g>

        <!-- Crouching Legs (holding breath) -->
        <g class="legs-crouching">
          <path d="M 43 116 L 34 127 L 46 132 L 54 120 Z" fill="${skin}" stroke="${outline}" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M 77 116 L 86 127 L 74 132 L 66 120 Z" fill="${skin}" stroke="${outline}" stroke-width="2.4" stroke-linejoin="round"/>
          <ellipse cx="42" cy="134" rx="9.5" ry="4.5" fill="#334155" stroke="${outline}" stroke-width="2.2"/>
          <ellipse cx="78" cy="134" rx="9.5" ry="4.5" fill="#334155" stroke="${outline}" stroke-width="2.2"/>
        </g>

        <!-- Kicking Legs (Soccer & Đá cầu!) -->
        <g class="legs-kicking">
          <rect x="44" y="119" width="9" height="16" rx="4" fill="${skin}" stroke="${outline}" stroke-width="2.3"/>
          <ellipse cx="47" cy="136" rx="9.5" ry="4.5" fill="#334155" stroke="${outline}" stroke-width="2.2"/>
          <g class="kick-leg">
            <path d="M 65 117 L 85 112 L 88 121 L 67 125 Z" fill="${skin}" stroke="${outline}" stroke-width="2.3" stroke-linejoin="round"/>
            <ellipse cx="89" cy="117" rx="8.5" ry="4.5" transform="rotate(-18 89 117)" fill="#334155" stroke="${outline}" stroke-width="2.2"/>
          </g>
        </g>

        <!-- Athletic Sport Arms (balance arms for soccer, đá cầu, jump-rope jumper) -->
        <g class="arms-sport">
          <path d="M 39 83 Q 23 76 19 88" fill="none" stroke="${outline}" stroke-width="11" stroke-linecap="round"/>
          <path d="M 39 83 Q 23 76 19 88" fill="none" stroke="${skin}" stroke-width="6.5" stroke-linecap="round"/>
          <circle cx="19" cy="89" r="4.5" fill="${skin}" stroke="${outline}" stroke-width="2.1"/>

          <path d="M 81 83 Q 98 76 102 88" fill="none" stroke="${outline}" stroke-width="11" stroke-linecap="round"/>
          <path d="M 81 83 Q 98 76 102 88" fill="none" stroke="${skin}" stroke-width="6.5" stroke-linecap="round"/>
          <circle cx="102" cy="89" r="4.5" fill="${skin}" stroke="${outline}" stroke-width="2.1"/>
        </g>

        <!-- Jump-Rope Turner Arms (holding wooden handle toward jumper!) -->
        <g class="arms-rope-turner">
          <path d="M 39 83 Q 26 95 31 105" fill="none" stroke="${outline}" stroke-width="11" stroke-linecap="round"/>
          <path d="M 39 83 Q 26 95 31 105" fill="none" stroke="${skin}" stroke-width="6.5" stroke-linecap="round"/>
          <circle cx="31" cy="106" r="4.5" fill="${skin}" stroke="${outline}" stroke-width="2.1"/>

          <g class="rope-hand">
            <path d="M 81 83 Q 95 89 104 84" fill="none" stroke="${outline}" stroke-width="11" stroke-linecap="round"/>
            <path d="M 81 83 Q 95 89 104 84" fill="none" stroke="${skin}" stroke-width="6.5" stroke-linecap="round"/>
            <rect x="102" y="79" width="7" height="12" rx="3" fill="#b45309" stroke="${outline}" stroke-width="2"/>
            <circle cx="104" cy="84" r="4.5" fill="${skin}" stroke="${outline}" stroke-width="2.1"/>
          </g>
        </g>

        <!-- Ô Ăn Quan Reaching Arms (reaching forward down to scoop pebbles!) -->
        <g class="arms-oanquan">
          <path d="M 39 84 Q 36 100 47 109" fill="none" stroke="${outline}" stroke-width="10.5" stroke-linecap="round"/>
          <path d="M 39 84 Q 36 100 47 109" fill="none" stroke="${skin}" stroke-width="6.2" stroke-linecap="round"/>
          <circle cx="48" cy="110" r="4.4" fill="${skin}" stroke="${outline}" stroke-width="2"/>

          <path class="oaq-scoop-hand" d="M 81 84 Q 96 96 98 110" fill="none" stroke="${outline}" stroke-width="10.5" stroke-linecap="round"/>
          <path class="oaq-scoop-hand" d="M 81 84 Q 96 96 98 110" fill="none" stroke="${skin}" stroke-width="6.2" stroke-linecap="round"/>
          <circle class="oaq-scoop-hand" cx="98" cy="111" r="4.6" fill="${skin}" stroke="${outline}" stroke-width="2"/>
        </g>

        <!-- Badminton Arms (balance arm + swinging racket arm!) -->
        <g class="arms-badminton">
          <path d="M 39 83 Q 24 88 22 98" fill="none" stroke="${outline}" stroke-width="11" stroke-linecap="round"/>
          <path d="M 39 83 Q 24 88 22 98" fill="none" stroke="${skin}" stroke-width="6.5" stroke-linecap="round"/>
          <circle cx="22" cy="99" r="4.5" fill="${skin}" stroke="${outline}" stroke-width="2.1"/>

          <g class="badminton-arm-swing">
            <path d="M 81 83 Q 98 78 103 68" fill="none" stroke="${outline}" stroke-width="11" stroke-linecap="round"/>
            <path d="M 81 83 Q 98 78 103 68" fill="none" stroke="${skin}" stroke-width="6.5" stroke-linecap="round"/>
            <circle cx="104" cy="67" r="4.8" fill="${skin}" stroke="${outline}" stroke-width="2.1"/>
          </g>
        </g>

        <!-- Lively Recess Arms (one relaxed, one gesturing/waving!) -->
        <g class="arms-calm">
          <path d="M 39 83 Q 25 94 29 105" fill="none" stroke="${outline}" stroke-width="11" stroke-linecap="round"/>
          <path d="M 39 83 Q 25 94 29 105" fill="none" stroke="${skin}" stroke-width="6.5" stroke-linecap="round"/>
          <circle cx="29" cy="106" r="4.5" fill="${skin}" stroke="${outline}" stroke-width="2.1"/>

          <path class="arm-wave" d="M 81 83 Q 98 80 103 68" fill="none" stroke="${outline}" stroke-width="11" stroke-linecap="round"/>
          <path class="arm-wave" d="M 81 83 Q 98 80 103 68" fill="none" stroke="${skin}" stroke-width="6.5" stroke-linecap="round"/>
          <circle class="arm-wave" cx="104" cy="66" r="5" fill="${skin}" stroke="${outline}" stroke-width="2.1"/>
        </g>

        <!-- Front-facing Torso, Uniform & Red Scarf (hidden during side-profile sprint!) -->
        <g class="torso-front">
          ${lowerUniform}

          <!-- White School Shirt with Soft Shading -->
          <path d="M 39 78 Q 60 73 81 78 L 82 102 L 38 102 Z" fill="#ffffff" stroke="${outline}" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M 62 78 L 81 78 L 82 102 L 66 102 Z" fill="#e2e8f0" opacity="0.5"/>
          <!-- Shirt Sleeves -->
          <path d="M 39 78 L 27 89 L 35 96 L 43 86 Z" fill="#ffffff" stroke="${outline}" stroke-width="2.3" stroke-linejoin="round"/>
          <path d="M 81 78 L 94 87 L 87 95 L 77 86 Z" fill="#ffffff" stroke="${outline}" stroke-width="2.3" stroke-linejoin="round"/>

          <!-- Khăn quàng đỏ (Detailed Red Scarf) -->
          <path d="M 44 76 L 60 88 L 76 76 Q 60 80 44 76 Z" fill="#ef4444" stroke="${outline}" stroke-width="2.2" stroke-linejoin="round"/>
          <circle cx="60" cy="86" r="3.5" fill="#dc2626" stroke="${outline}" stroke-width="1.8"/>
          <path d="M 57 88 L 51 101 L 59 96 L 62 101 L 63 88 Z" fill="#dc2626" stroke="${outline}" stroke-width="1.9" stroke-linejoin="round"/>
          <path d="M 61 88 L 65 99 L 70 95 L 64 87 Z" fill="#b91c1c" stroke="${outline}" stroke-width="1.9" stroke-linejoin="round"/>
        </g>

        <!-- 3/4 Side-Profile Sprinting Body (facing RIGHT with contra-lateral stride & wind-blown scarf!) -->
        <g class="body-running">
          <!-- Far Arm (behind torso) -->
          <g class="run-arm-far">
            <path d="M 64 83 L 61 95 L 76 93" fill="none" stroke="${outline}" stroke-width="10.5" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M 64 83 L 61 95 L 76 93" fill="none" stroke="${skinShade}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="77" cy="93" r="4.6" fill="${skinShade}" stroke="${outline}" stroke-width="2"/>
          </g>

          <!-- Far Leg (bent running stride behind) -->
          <g class="run-leg-far">
            <path d="M 56 113 L 66 123 L 55 134 L 49 131 L 57 123 L 49 116 Z" fill="${skinShade}" stroke="${outline}" stroke-width="2.3" stroke-linejoin="round"/>
            <path d="M 49 133 Q 60 130 68 135 Q 60 139 48 137 Z" fill="#1e293b" stroke="${outline}" stroke-width="2.1" stroke-linejoin="round"/>
          </g>

          <!-- Near Leg (bent running stride in front) -->
          <g class="run-leg-near">
            <path d="M 55 113 L 66 124 L 55 135 L 49 132 L 57 123 L 48 116 Z" fill="${skin}" stroke="${outline}" stroke-width="2.4" stroke-linejoin="round"/>
            <path d="M 50 133 Q 62 130 70 135 Q 61 140 49 138 Z" fill="#334155" stroke="${outline}" stroke-width="2.2" stroke-linejoin="round"/>
          </g>

          <!-- Side-profile Skirt / Shorts -->
          ${lowerRunning}

          <!-- Wind-blown Khăn quàng đỏ tails streaming LEFT -->
          <g class="run-scarf">
            <path d="M 62 82 Q 40 84 23 93 L 29 98 Q 45 90 64 86 Z" fill="#dc2626" stroke="${outline}" stroke-width="1.9" stroke-linejoin="round"/>
            <path d="M 59 84 Q 36 89 19 101 L 26 104 Q 42 94 62 87 Z" fill="#b91c1c" stroke="${outline}" stroke-width="1.9" stroke-linejoin="round"/>
          </g>

          <!-- Side-profile School Shirt -->
          <path d="M 46 77 Q 62 73 75 78 L 74 102 L 45 102 Z" fill="#ffffff" stroke="${outline}" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M 46 77 L 56 77 L 55 102 L 45 102 Z" fill="#e2e8f0" opacity="0.55"/>

          <!-- Scarf collar & front knot -->
          <path d="M 49 77 Q 62 84 74 78 L 69 86 Q 57 88 47 82 Z" fill="#ef4444" stroke="${outline}" stroke-width="2.1" stroke-linejoin="round"/>
          <circle cx="67" cy="83" r="3.4" fill="#dc2626" stroke="${outline}" stroke-width="1.8"/>

          <!-- Near Arm (bent 90 deg pumping across torso!) -->
          <g class="run-arm-near">
            <path d="M 53 79 L 44 88 L 53 93 L 61 84 Z" fill="#ffffff" stroke="${outline}" stroke-width="2.2" stroke-linejoin="round"/>
            <path d="M 54 84 L 50 97 L 67 96" fill="none" stroke="${outline}" stroke-width="10.8" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M 54 84 L 50 97 L 67 96" fill="none" stroke="${skin}" stroke-width="6.2" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="68" cy="95" r="4.8" fill="${skin}" stroke="${outline}" stroke-width="2.1"/>
          </g>
        </g>

        <!-- Back Hair -->
        ${backHair}

        <!-- Ears -->
        <circle cx="33" cy="58" r="6" fill="${skin}" stroke="${outline}" stroke-width="2.4"/>
        <circle cx="33" cy="58" r="2.6" fill="${skinShade}"/>
        <circle cx="87" cy="58" r="6" fill="${skin}" stroke="${outline}" stroke-width="2.4"/>
        <circle cx="87" cy="58" r="2.6" fill="${skinShade}"/>

        <!-- Head -->
        <ellipse cx="60" cy="54" rx="28" ry="25" fill="${skin}" stroke="${outline}" stroke-width="2.7"/>

        <!-- Blue Panic Forehead Shading -->
        <path class="panic-tint" d="M 33 48 Q 60 27 87 48 L 87 57 Q 60 54 33 57 Z" fill="url(#panicBlueGrad)" opacity="0.88"/>

        <!-- Front Hair Bangs & Shine -->
        ${frontBangs}
        ${bowSvg}

        <!-- Rosy Cheeks -->
        <ellipse cx="42" cy="65" rx="5.2" ry="2.8" fill="#fb7185" opacity="0.5"/>
        <ellipse cx="78" cy="65" rx="5.2" ry="2.8" fill="#fb7185" opacity="0.5"/>

        <!-- Calm / Happy Sparkling Face (idle recess) -->
        <g class="face-calm">
          <!-- Cute Eyebrows -->
          <path d="M 43 49 Q 48 47 52 49" fill="none" stroke="${outline}" stroke-width="1.9" stroke-linecap="round"/>
          <path d="M 68 49 Q 72 47 77 49" fill="none" stroke="${outline}" stroke-width="1.9" stroke-linecap="round"/>
          <!-- Sparkling Anime Eyes -->
          <ellipse cx="48" cy="58" rx="4.8" ry="5.5" fill="#1e1614"/>
          <circle cx="46.4" cy="56" r="1.9" fill="#ffffff"/>
          <circle cx="49.5" cy="60.5" r="1" fill="#ffffff"/>
          <ellipse cx="72" cy="58" rx="4.8" ry="5.5" fill="#1e1614"/>
          <circle cx="70.4" cy="56" r="1.9" fill="#ffffff"/>
          <circle cx="73.5" cy="60.5" r="1" fill="#ffffff"/>
          <!-- Happy Smile / Chatting Mouth -->
          <path class="mouth-smile" d="M 55 68 Q 60 72.5 65 68" fill="none" stroke="${outline}" stroke-width="2.2" stroke-linecap="round"/>
          <path class="mouth-talk" d="M 54 67 Q 60 65 66 67 Q 65 74 60 74 Q 55 74 54 67 Z" fill="#991b1b" stroke="${outline}" stroke-width="1.8"/>
        </g>

        <!-- Crouching Worried Face (holding breath) -->
        <g class="face-crouching">
          <path d="M 41 50 L 53 47" fill="none" stroke="${outline}" stroke-width="2.3" stroke-linecap="round"/>
          <path d="M 79 50 L 67 47" fill="none" stroke="${outline}" stroke-width="2.3" stroke-linecap="round"/>
          <ellipse cx="48" cy="58" rx="4.5" ry="5" fill="#1e1614"/>
          <circle cx="46.5" cy="56.2" r="1.6" fill="#ffffff"/>
          <ellipse cx="72" cy="58" rx="4.5" ry="5" fill="#1e1614"/>
          <circle cx="70.5" cy="56.2" r="1.6" fill="#ffffff"/>
          <path d="M 83 44 Q 87 49 83 53 Q 79 49 83 44 Z" fill="#38bdf8" stroke="#0284c7" stroke-width="1.3"/>
          <path d="M 53 69 Q 57 66 60 69 Q 63 72 67 69" fill="none" stroke="${outline}" stroke-width="2.3" stroke-linecap="round"/>
        </g>

        <!-- Panicked Freeze Face (wide eyes, sweat drops, open mouth) -->
        <g class="face-panic">
          <ellipse cx="48" cy="58" rx="6.2" ry="6.8" fill="#ffffff" stroke="${outline}" stroke-width="2"/>
          <circle cx="48" cy="59" r="2.5" fill="#1e1614"/>
          <ellipse cx="72" cy="58" rx="6.2" ry="6.8" fill="#ffffff" stroke="${outline}" stroke-width="2"/>
          <circle cx="72" cy="59" r="2.5" fill="#1e1614"/>
          <path d="M 82 46 Q 86 51 82 55 Q 78 51 82 46 Z" fill="#38bdf8" stroke="#0284c7" stroke-width="1.3"/>
          <path d="M 51 67 Q 60 63 69 67 Q 68 75.5 60 75.5 Q 52 75.5 51 67 Z" fill="#991b1b" stroke="${outline}" stroke-width="2"/>
          <ellipse cx="60" cy="73" rx="4.5" ry="2.2" fill="#fb7185"/>
        </g>

        <!-- Sprinting Crying Face (> < eyes + flying sweat drops!) -->
        <g class="face-running">
          <path d="M 43 54 L 52 58 L 43 62" fill="none" stroke="${outline}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M 77 54 L 68 58 L 77 62" fill="none" stroke="${outline}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M 32 43 Q 26 48 30 53 Q 35 49 32 43 Z" fill="#38bdf8" stroke="#0284c7" stroke-width="1.3"/>
          <path d="M 88 43 Q 94 48 90 53 Q 85 49 88 43 Z" fill="#38bdf8" stroke="#0284c7" stroke-width="1.3"/>
          <path d="M 50 67 Q 60 62 70 67 Q 69 77 60 77 Q 51 77 50 67 Z" fill="#991b1b" stroke="${outline}" stroke-width="2.2"/>
          <ellipse cx="60" cy="74" rx="5" ry="2.4" fill="#fb7185"/>
        </g>

        ${glassesSvg}

        <!-- Panicked Hands on Cheeks -->
        <g class="hands-panic">
          <ellipse cx="35" cy="67" rx="6.5" ry="7.5" fill="${skin}" stroke="${outline}" stroke-width="2.4"/>
          <ellipse cx="85" cy="67" rx="6.5" ry="7.5" fill="${skin}" stroke="${outline}" stroke-width="2.4"/>
        </g>

        <!-- Crouching Hands Covering Ears/Head -->
        <g class="hands-crouching">
          <path d="M 32 76 Q 27 64 33 52" fill="none" stroke="${skin}" stroke-width="7.5" stroke-linecap="round"/>
          <path d="M 32 76 Q 27 64 33 52" fill="none" stroke="${outline}" stroke-width="2.3" stroke-linecap="round"/>
          <ellipse cx="34" cy="52" rx="6" ry="7.5" fill="${skin}" stroke="${outline}" stroke-width="2.4"/>
          <path d="M 88 76 Q 93 64 87 52" fill="none" stroke="${skin}" stroke-width="7.5" stroke-linecap="round"/>
          <path d="M 88 76 Q 93 64 87 52" fill="none" stroke="${outline}" stroke-width="2.3" stroke-linecap="round"/>
          <ellipse cx="86" cy="52" rx="6" ry="7.5" fill="${skin}" stroke="${outline}" stroke-width="2.4"/>
        </g>

        <!-- Badminton Racket (visible when playing badminton!) -->
        <g class="badminton-racket">
          <line x1="103" y1="68" x2="118" y2="46" stroke="#1e293b" stroke-width="3.2" stroke-linecap="round"/>
          <ellipse cx="123" cy="36" rx="10" ry="13" transform="rotate(28 123 36)" fill="rgba(224,242,254,0.35)" stroke="#0284c7" stroke-width="2.5"/>
          <line x1="115" y1="35" x2="131" y2="37" stroke="#94a3b8" stroke-width="1"/>
          <line x1="120" y1="26" x2="126" y2="46" stroke="#94a3b8" stroke-width="1"/>
        </g>

        <!-- Sneaky Prank Props ("Chọc Mực!") -->
        <g class="tease-prop">
          <circle cx="99" cy="84" r="5" fill="${skin}" stroke="${outline}" stroke-width="2.1"/>
          <g class="prank-twig">
            <path d="M 84 86 L 100 84 L 132 95" fill="none" stroke="#78350f" stroke-width="4.5" stroke-linecap="round"/>
            <path d="M 118 90 Q 124 81 130 85 Q 126 92 118 90 Z" fill="#22c55e" stroke="${outline}" stroke-width="1.6"/>
          </g>
          <g class="prank-feather">
            <path d="M 96 86 L 128 74" fill="none" stroke="#92400e" stroke-width="3" stroke-linecap="round"/>
            <path d="M 112 80 Q 124 61 138 69 Q 132 84 114 82 Z" fill="#fb923c" stroke="${outline}" stroke-width="2" stroke-linejoin="round"/>
            <path d="M 121 76 Q 130 67 137 70" fill="none" stroke="#fef08a" stroke-width="2" stroke-linecap="round"/>
          </g>
          <g class="prank-balloon">
            <path d="M 101 84 Q 112 72 118 58" fill="none" stroke="#475569" stroke-width="2" stroke-linecap="round"/>
            <ellipse cx="122" cy="43" rx="14" ry="17" fill="#ef4444" stroke="${outline}" stroke-width="2.4"/>
            <ellipse cx="117" cy="36" rx="4" ry="6" transform="rotate(-20 117 36)" fill="#fca5a5" opacity="0.8"/>
            <polygon points="118,60 123,60 120,64" fill="#dc2626" stroke="${outline}" stroke-width="1.4"/>
          </g>
          <g class="prank-bone">
            <g transform="translate(116, 82) rotate(-14)">
              <circle cx="-11" cy="-4" r="5" fill="#fef9c3" stroke="${outline}" stroke-width="2"/>
              <circle cx="-11" cy="4" r="5" fill="#fef9c3" stroke="${outline}" stroke-width="2"/>
              <circle cx="11" cy="-4" r="5" fill="#fef9c3" stroke="${outline}" stroke-width="2"/>
              <circle cx="11" cy="4" r="5" fill="#fef9c3" stroke="${outline}" stroke-width="2"/>
              <rect x="-11" y="-4.5" width="22" height="9" fill="#fef9c3" stroke="${outline}" stroke-width="2"/>
            </g>
          </g>
        </g>
      </svg>
    `;
  }

  MucGame.Sprites = {
    RECESS_LINES,
    TIPTOE_LINES,
    TEASE_LINES,
    WATCH_TEASE_LINES,
    SQUEAK_PANIC_LINES,
    PRANK_LINES,
    SOCCER_LINES,
    BADMINTON_LINES,
    DACAU_LINES,
    JUMPROPE_LINES,
    OANQUAN_LINES,
    ACCIDENT_LINES,
    PANIC_LINES,
    CHASE_LINES,
    STUMBLE_LINES,
    CAUGHT_BUBBLES,
    getStudentTraits,
    createStudentSvg,
  };
})(window);
