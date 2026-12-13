(function attachStorageModule(global) {
  "use strict";

  const MucGame = (global.MucGame = global.MucGame || {});

  const LEGACY_STORAGE_KEY = "muc_oi_dung_day_state_v1";
  const STORAGE_KEY = "muc_oi_dung_day_state_v2";

  const PRESET_CLASSES = [
    {
      id: "class_1",
      name: "Lớp 7A1",
      students: [
        "Lý Ngọc Anh",
        "Nguyễn Quỳnh Anh",
        "Nguyễn Gia Bảo",
        "Y Bin",
        "Thào A Bình",
        "H' THỊ BUSIR",
        "Phan Thị Minh Diệu",
        "Cư Trần Duy",
        "Lê Phát Đạt",
        "K' Đủ Sơ Nar Đăng",
        "Mông Hoàng Đức",
        "Nguyễn Hà Giang",
        "Phạm Thị Thanh Hà",
        "Nguyễn Hải",
        "Nguyễn Trần Ngọc Hân",
        "Nguyễn Đình Hiền",
        "Lê Gia Huy",
        "Phùng Minh Hữu",
        "Phạm Khánh Linh",
        "Lã Thị Ngọc Mai",
        "Ngô Thị Diễm My",
        "Giàng Thị Phương Ngai",
        "Lý Thị Thùy Ngân",
        "Mã Thị Như Ngọc",
        "Nguyễn Trần Bảo Ngọc",
        "Phạm Đình Nhật",
        "Lê Uyên Nhi",
        "Lý Văn Phin",
        "Sùng Seo Phong",
        "Ma A Phử",
        "Trần Thiện Bảo Quân",
        "Y' Biển Rlông",
        "Giàng A Sài",
        "H' Lịch Bu Sir",
        "H' Sa Nét Bu Sir",
        "Sùng Thị Sơ",
        "Tráng A Sứa",
        "Quách Văn Tài",
        "Giàng A Tăng",
        "Đỗ Thị Phương Thanh",
        "Đoàn Duy Thành",
        "Ma Xuân Thu",
        "Phạm Quang Thuận",
        "H' Ja Bet Bu Trang",
        "Nguyễn Thị Kiều Trinh",
        "Trần Thị Cẩm Tú",
        "Nguyễn Đình Tuấn",
        "Nguyễn Quốc Tuấn",
        "Vũ Thanh Tùng",
        "Khuất Duy Vũ",
      ],
    },
    {
      id: "class_2",
      name: "Lớp 7A2",
      students: [
        "Bàn Thị Ngọc Bích",
        "Giàng A Bình",
        "H' Ly Na Busir",
        "H' Phạm Busir",
        "Thào A Chếnh",
        "Ma Văn Chung",
        "Sùng A Dũng",
        "Lại Thế Đạt",
        "Y' Ja Đan Sanar Đăng",
        "Lý Thị Đẹp",
        "Giàng A Đông",
        "Vũ Anh Đức",
        "Nguyễn Thị Hoa",
        "Trần Diệu Hoàng",
        "Sùng A Hồng",
        "Lý Mạnh Hùng",
        "Bùi Ngọc Huy",
        "Vũ Nhật Huy",
        "Vàng Thị Hương",
        "Phan Đình Thiên Khôi",
        "Lê Thiên Kim",
        "Nguyễn Ánh Linh",
        "Trần Thị Thu Loan",
        "Sùng Văn Minh",
        "Hạng Trung Ngọc",
        "Lục Thảo Nguyên",
        "Nguyễn Hoàng Khôi Nguyên",
        "Phạm Bảo Nguyên",
        "Trương Văn Khải Nguyên",
        "Giàng A Nhà",
        "Đinh Doanh Nhân",
        "K' Khải Nting",
        "K' Vĩ Lơ Ố",
        "H' Hồ Thu Trang Rlong Phe",
        "Trần Văn Phong",
        "Lý Minh Phúc",
        "Hoàng Kim Phượng",
        "Trương Tấn Sang",
        "H' Dược Bu Sir",
        "Cháng Thị Sua",
        "Mạc Như Thiên",
        "Trần Anh Thư",
        "Mông Thị Thùy Trâm",
        "Giàng A Tú",
        "Nguyễn Hà Hữu Tuyên",
        "Lê Hoàng Thanh Tuyền",
        "Vũ Thị Hồng Vân",
        "Nguyễn Thị Tường Vy",
        "Chéo Thị Hải Yến",
      ],
    },
    {
      id: "class_3",
      name: "Lớp 7A3",
      students: [
        "Lê Tuấn Anh",
        "Nguyễn Ngọc Anh",
        "Sùng Thị Chân",
        "Lê Văn Cường",
        "Thào Thị Dênh",
        "Trần Quang Dũng",
        "Lữ Hà Nhật Đan",
        "K' THÁI BÌNH AN SANAR Đăng",
        "Lý Vằn Ên",
        "Tráng A Đa Ni Ên",
        "Hầu Thị Gàu",
        "K' Ngọc Cẩn Nao Glê",
        "Trương Thanh Hằng",
        "Lê Hoàng Ngọc Hân",
        "Giàng A Hỏa",
        "Dương Hoàng Hoài",
        "Nông Thị Hương",
        "H' Rin R' But Jố",
        "Vy Tuấn Khang",
        "Nguyễn Diệu Linh",
        "H' Ơn Sanar Lố",
        "Nguyễn Văn Lượng",
        "Nguyễn Thị Khánh Ly",
        "Vàng Pham Mẩy",
        "Y' Giác Ta Mong",
        "Nguyễn Thảo My",
        "H' Mi N'Ting",
        "Lê Nguyễn Hoàng Ngân",
        "Trần Lê Khánh Ngân",
        "Nguyễn Hà Hoàng Nguyên",
        "Nguyễn Thị Linh Nhi",
        "Lại Nguyễn Tấn Phát",
        "Thân Hoàng Phúc",
        "H' Quyền Pul",
        "Bùi Hoàng Mạnh Quân",
        "Trần Quang Quân",
        "Phạm Như Quỳnh",
        "Y' Quý R'Bút",
        "Giàng A Thành",
        "Thào A Thề",
        "Bùi Thuỷ Tiên",
        "Phạm Nguyễn Thuỷ Tiên",
        "Lê Thuỳ Cẩm Tú",
        "Lý Anh Tú",
        "Lý Thị Tùng",
        "Cư A Vang",
        "Nguyễn Đình Tuấn Vũ",
        "Nguyễn Hoàng Lê Vỹ",
        "Đào Thiên Như Ý",
      ],
    },
    {
      id: "class_4",
      name: "Lớp 7A4",
      students: [
        "Ninh Vũ Bảo An",
        "Trần Tuấn Anh",
        "Đỗ Ngọc Ánh",
        "Hoàng Duy Ánh",
        "Vi Thị Ngọc Ánh",
        "Hoàng A Chá",
        "Vàng Nảy Chòi",
        "H’ My Lan Long Ding",
        "K’ Khảo R’but Dú",
        "Triệu Thị Duyên",
        "Vàng Thị É",
        "Y- Trần Cảnh Phê Gạch",
        "Sùng A Giống",
        "Hoàng Ngọc Hải",
        "Giàng A Hành",
        "Trần Nguyễn Hiền",
        "Nguyễn Hữu Hiệp",
        "Ma A Hoàng",
        "Triệu Minh Hoàng",
        "Nguyễn Hoàng Huy",
        "Nguyễn Văn Hưng",
        "Nguyễn Văn Khánh",
        "Nguyễn Đăng Khoa",
        "Hạng A Kỷ",
        "Hoàng Vũ Thùy Linh",
        "K' Lã R' lông",
        "Lê Thanh Minh",
        "Lê Thị Kim Ngọc",
        "Dương Gia Nhi",
        "Hoàng Tuyết Nhi",
        "Nguyễn Thị Quỳnh Như",
        "Sùng Seo Phành",
        "Hồ Công Nhật Phát",
        "Khuất Hữu Phát",
        "H’ Ngọc R’Long Phe",
        "H’ Nhiệm R’ Long Phe",
        "Sùng A Phong",
        "Bàn Tiến Phụng",
        "Thào Thị Phương",
        "H’ Phượng Phê Pul",
        "Y’ Vun Bu Sir",
        "Cư Thị Sở",
        "Lê Văn Thiên Thành",
        "Lý Thị Thạo",
        "Nguyễn Hà Trang",
        "Ngô Phương Uyên",
        "Phạm Phương Uyên",
        "Đỗ Ngọc Bảo Vi",
        "Trần Thảo Vy",
        "Huỳnh Thị Như Ý",
      ],
    },
  ];

  const DEFAULT_STUDENTS = PRESET_CLASSES[0].students;

  const DEFAULT_QUESTIONS = [
    "Trả lời 1 câu hỏi bài cũ — được quyền dùng 1 phao 'Hỏi tổ trưởng'!",
    "Tóm tắt nội dung bài học trước trong 15 giây không được vấp!",
    "Đọc 1 từ khóa quan trọng và giải thích xem lớp có đồng ý không!",
    "Chỉ định 1 người bạn bất kỳ cùng lên trả lời câu hỏi đôi!",
    "Trả lời nhanh 1 câu hỏi của thầy/cô — đúng được cả lớp vỗ tay 10 điểm!",
    "Thả tim cho cả lớp một cái thật tươi rồi trả lời câu hỏi bài cũ!",
  ];

  function createStudentRecord(name, index) {
    return {
      id: `sv_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`,
      name: String(name || "").trim(),
      present: true,
      picked: false,
    };
  }

  function createClassRecord(preset) {
    return {
      id: preset.id,
      name: preset.name,
      students: preset.students.map(createStudentRecord),
      history: [],
    };
  }

  function getActiveClass(state) {
    if (!Array.isArray(state.classes) || state.classes.length === 0) return null;
    return state.classes.find((c) => c.id === state.activeClassId) || state.classes[0];
  }

  /**
   * Synchronizes top-level `state.students` and `state.history` with the active class entry.
   */
  function syncActiveClass(state) {
    const active = getActiveClass(state);
    if (!active) return state;
    state.activeClassId = active.id;
    active.students = Array.isArray(state.students) ? state.students : active.students;
    active.history = Array.isArray(state.history) ? state.history : active.history;
    return state;
  }

  function createDefaultState() {
    const classes = PRESET_CLASSES.map(createClassRecord);
    return {
      classes,
      activeClassId: classes[0].id,
      students: classes[0].students,
      history: classes[0].history,
      questions: DEFAULT_QUESTIONS.slice(),
      settings: {
        noRepeat: true,
        showQuestion: true,
        soundEnabled: true,
        speed: "normal",
      },
    };
  }

  /**
   * Loads persisted multi-class state, carrying over legacy v1 questions/settings if available.
   */
  function loadState() {
    try {
      const defaults = createDefaultState();
      const rawV2 = global.localStorage.getItem(STORAGE_KEY);

      if (!rawV2) {
        const rawV1 = global.localStorage.getItem(LEGACY_STORAGE_KEY);
        if (rawV1) {
          try {
            const legacy = JSON.parse(rawV1);
            if (Array.isArray(legacy.questions) && legacy.questions.length > 0) {
              defaults.questions = legacy.questions;
            }
            if (legacy.settings && typeof legacy.settings === "object") {
              defaults.settings = { ...defaults.settings, ...legacy.settings };
            }
          } catch (_err) {
            // Ignore malformed legacy storage.
          }
        }
        return defaults;
      }

      const parsed = JSON.parse(rawV2);
      const placeholderNames = {
        class_1: { oldNames: ["Lớp 1", "Lớp 7A"], nextName: "Lớp 7A1" },
        class_2: { oldNames: ["Lớp 2", "Lớp 7B"], nextName: "Lớp 7A2" },
        class_3: { oldNames: ["Lớp 3", "Lớp 7C"], nextName: "Lớp 7A3" },
        class_4: { oldNames: ["Lớp 4", "Lớp 7D"], nextName: "Lớp 7A4" },
      };
      const classes = Array.isArray(parsed.classes) && parsed.classes.length > 0
        ? parsed.classes.map((cls, idx) => {
            const id = cls.id || `class_${idx + 1}`;
            let name = String(cls.name || `Lớp 7A${idx + 1}`).trim();
            const mapInfo = placeholderNames[id];
            if (mapInfo && mapInfo.oldNames.includes(name)) {
              name = mapInfo.nextName;
            }
            return {
              id,
              name,
              students: Array.isArray(cls.students) ? cls.students : [],
              history: Array.isArray(cls.history) ? cls.history : [],
            };
          })
        : defaults.classes;

      const activeClass = classes.find((c) => c.id === parsed.activeClassId) || classes[0];

      return {
        classes,
        activeClassId: activeClass.id,
        students: activeClass.students,
        history: activeClass.history,
        questions: Array.isArray(parsed.questions) ? parsed.questions : defaults.questions,
        settings: {
          ...defaults.settings,
          ...(parsed.settings || {}),
        },
      };
    } catch (_err) {
      return createDefaultState();
    }
  }

  function saveState(state) {
    try {
      syncActiveClass(state);
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        classes: state.classes,
        activeClassId: state.activeClassId,
        questions: state.questions,
        settings: state.settings,
      }));
    } catch (_err) {
      // Ignore storage quota / private mode errors safely.
    }
  }

  function switchClass(state, classId) {
    syncActiveClass(state);
    const target = state.classes.find((c) => c.id === classId);
    if (!target) return false;
    state.activeClassId = target.id;
    state.students = target.students;
    state.history = target.history;
    return true;
  }

  function renameActiveClass(state, newName) {
    const clean = String(newName || "").trim();
    const active = getActiveClass(state);
    if (!clean || !active) return false;
    active.name = clean;
    return true;
  }

  function addClass(state, className) {
    syncActiveClass(state);
    const clean = String(className || "").trim() || `Lớp ${state.classes.length + 1}`;
    const newClass = {
      id: `class_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      name: clean,
      students: [],
      history: [],
    };
    state.classes.push(newClass);
    state.activeClassId = newClass.id;
    state.students = newClass.students;
    state.history = newClass.history;
    return newClass;
  }

  function getPresetStudentsForClass(classId) {
    const preset = PRESET_CLASSES.find((p) => p.id === classId) || PRESET_CLASSES[0];
    return preset.students.map(createStudentRecord);
  }

  function parseLines(rawText) {
    return rawText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  }

  MucGame.Storage = {
    PRESET_CLASSES,
    DEFAULT_STUDENTS,
    DEFAULT_QUESTIONS,
    createStudentRecord,
    getActiveClass,
    syncActiveClass,
    switchClass,
    renameActiveClass,
    addClass,
    getPresetStudentsForClass,
    loadState,
    saveState,
    parseLines,
  };
})(window);
