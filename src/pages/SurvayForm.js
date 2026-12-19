import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../config/AuthContext";
import apiPath from "../isProduction";

import "./SurvayForm.scss";
import WorkSpot from "../components/WorkSpot";
import ImageUploadSlot from "../components/ImageUploadSlot.jsx";
import Suggestions from "../components/OwnerSuggestions.jsx";

const toYyyyMmDd = (val) => {
  if (!val) return "";
  let raw = val;
  if (typeof raw === "string" && raw.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(raw);
      raw = parsed?.time || parsed?.date || "";
    } catch {
      // keep raw
    }
  }
  const str = String(raw || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;

  const d = new Date(str);
  if (isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const AUTO_SYNC_NAME_CATEGORIES = [
  "ધાર્મિક સ્થળ",
  "સરકારી મિલ્ક્ત",
  "લોકફાળાની જાહેર મિલ્કત",
];

const formatDisplayDate = (yyyyMmDd) => {
  if (!yyyyMmDd || !/^\d{4}-\d{2}-\d{2}$/.test(yyyyMmDd)) return "—";
  const [yyyy, mm, dd] = yyyyMmDd.split("-");
  return `${dd}/${mm}/${yyyy}`;
};

// --- Constants for Local Storage Keys ---
const FORM_DATA_KEY = "surveyFormData";
const FLOORS_DATA_KEY = "surveyFloorsData";
const LOCAL_STORAGE_KEY = "fieldVisibility";
const FLOOR_OPTIONS = [
  { value: "ગ્રાઉન્ડ ફ્લોર", label: "0 ગ્રાઉન્ડ ફ્લોર" },
  { value: "પ્રથમ માળ", label: "1. પ્રથમ માળ" },
  { value: "બીજો માળ", label: "2. બીજો માળ" },
  { value: "ત્રીજો માળ", label: "3. ત્રીજો માળ" },
  { value: "ચોથો માળ", label: "4. ચોથો માળ" },
  { value: "પાંચમો માળ", label: "5. પાંચમો માળ" },
];

// --- Initial State Definition ---
const initialFormData = (user) => ({
  serialNumber: "",
  areaName: "",
  propertyNumber: "",
  ownerName: "",
  occName: "",
  oldPropertyNumber: "",
  mobileNumber: "",
  propertyNameOnRecord: "",
  houseCategory: "",
  kitchenCount: "",
  bathroomCount: "",
  verandaCount: "",
  tapCount: "",
  toiletCount: "",
  remarks: "",
  propertyPrice: "",
  bp: "",
  survayor: { id: user?.id, name: user?.name, time: new Date() },
  img1: "",
  img2: "",
  img3: "",
  isNew: true,
});

const initialFloorsState = [
  {
    floorType: "",
    roomDetails: [
      {
        type: "",
        roomHallShopGodown: "",
        slabRooms: "",
        tinRooms: "",
        woodenRooms: "",
        tileRooms: "",
      },
    ],
  },
];

function buildPropertyDescription(formData) {
  const descriptionParts = [];

  // ગણતરીઓને ગુજરાતી અંકોમાં રૂપાંતરિત કરવા માટેનું ફંક્શન
  const convertToArabicToGujaratiNumerals = (number) => {
    const arabicNumerals = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
    const gujaratiNumerals = ["૦", "૧", "૨", "૩", "૪", "૫", "૬", "૭", "૮", "૯"];
    let gujaratiNumber = String(number);
    for (let i = 0; i < arabicNumerals.length; i++) {
      gujaratiNumber = gujaratiNumber.replace(
        new RegExp(arabicNumerals[i], "g"),
        gujaratiNumerals[i],
      );
    }

    return gujaratiNumber;
  };

  let isFaliyu = false;

  // માળની વિગતોનું વર્ણન
  if (formData.floors && formData.floors.length > 0) {
    formData.floors.forEach((floor) => {
      if (floor.floorType === "ફળિયું") {
        isFaliyu = true;
        return;
      }

      let floorPrefix = "";

      if (floor.floorType && floor.floorType !== "ગ્રાઉન્ડ ફ્લોર") {
        floorPrefix = `ઉપરના ${floor.floorType.replace(" માળ", " માળે")} - `;
      }

      const floorDescriptionParts = [];

      // 2. રૂમની વિગતોનું વર્ણન
      if (floor.roomDetails && floor.roomDetails.length > 0) {
        floor.roomDetails.forEach((room) => {
          const roomType = room.type; // પાકા / કાચા / પ્લોટ
          const other = (room.description || "").trim();
          const roomParts = [];

          // Factory -> પ્લોટ પ્રકાર માટે અલગ સીધું વર્ણન
          if (roomType === "પ્લોટ") {
            const plotSubType =
              room.roomHallShopGodown === "other"
                ? other
                : room.roomHallShopGodown;

            if (plotSubType) {
              roomParts.push(
                `${plotSubType}${
                  other && room.roomHallShopGodown !== "other"
                    ? ` ${other}`
                    : ""
                }`.trim(),
              );
            }
          } else {
            const slabRoomsNum = Number(room.slabRooms || 0);
            const tinRoomsNum = Number(room.tinRooms || 0);
            const woodenRoomsNum = Number(room.woodenRooms || 0);
            const tileRoomsNum = Number(room.tileRooms || 0);

            if (slabRoomsNum > 0) {
              roomParts.push(
                `${roomType} સ્લેબવાળા ${
                  room.roomHallShopGodown === "other"
                    ? other
                    : room.roomHallShopGodown
                }-${convertToArabicToGujaratiNumerals(slabRoomsNum)}${
                  other && room.roomHallShopGodown !== "other"
                    ? ` ${other}`
                    : ""
                }`,
              );
            }

            if (tinRoomsNum > 0) {
              roomParts.push(
                `${roomType} પતરાવાળી ${
                  room.roomHallShopGodown === "other"
                    ? other
                    : room.roomHallShopGodown
                }-${convertToArabicToGujaratiNumerals(tinRoomsNum)}${
                  other && room.roomHallShopGodown !== "other"
                    ? ` ${other}`
                    : ""
                }`,
              );
            }

            if (woodenRoomsNum > 0) {
              roomParts.push(
                `${roomType} પીઢીયાવાળી ${
                  room.roomHallShopGodown === "other"
                    ? other
                    : room.roomHallShopGodown
                }-${convertToArabicToGujaratiNumerals(woodenRoomsNum)}${
                  other && room.roomHallShopGodown !== "other"
                    ? ` ${other}`
                    : ""
                }`,
              );
            }

            if (tileRoomsNum > 0) {
              roomParts.push(
                `${roomType} નળિયાવાળી ${
                  room.roomHallShopGodown === "other"
                    ? other
                    : room.roomHallShopGodown
                }-${convertToArabicToGujaratiNumerals(tileRoomsNum)}${
                  other && room.roomHallShopGodown !== "other"
                    ? ` ${other}`
                    : ""
                }`,
              );
            }

            if (
              slabRoomsNum === 0 &&
              tinRoomsNum === 0 &&
              woodenRoomsNum === 0 &&
              tileRoomsNum === 0 &&
              (room.roomHallShopGodown || other)
            ) {
              roomParts.push(
                `${roomType ? roomType : ""} ${
                  room.roomHallShopGodown === "other"
                    ? other
                    : room.roomHallShopGodown
                }${
                  other && room.roomHallShopGodown !== "other"
                    ? ` ${other}`
                    : ""
                }`.trim(),
              );
            }
          }

          if (roomParts.length > 0) {
            floorDescriptionParts.push(roomParts.join(", "));
          }
        });
      }

      if (floorDescriptionParts.length > 0) {
        descriptionParts.push(floorPrefix + floorDescriptionParts.join(", "));
      }
    });
  }

  // રસોડા, બાથરૂમ અને વરંડાની ગણતરી (વર્ણનના અંતે ઉમેરાશે)
  const amenitiesParts = [];

  if (isFaliyu) {
    amenitiesParts.push(`ફળિયું`);
  }

  if (Number(formData.kitchenCount) > 0) {
    amenitiesParts.push(
      `રસોડું-${convertToArabicToGujaratiNumerals(formData.kitchenCount)}`,
    );
  }

  if (Number(formData.bathroomCount) > 0) {
    amenitiesParts.push(
      `બાથરૂમ-${convertToArabicToGujaratiNumerals(formData.bathroomCount)}`,
    );
  }

  if (Number(formData.verandaCount) > 0) {
    amenitiesParts.push(
      `ફરજો-${convertToArabicToGujaratiNumerals(formData.verandaCount)}`,
    );
  }

  const finalDescription = descriptionParts.concat(amenitiesParts);

  return finalDescription.join(", ");
}

// ----------------------------------------

const SurvayForm = () => {
  const { user } = useAuth();
  const { id } = useParams();
  const isEditMode = !!id;
  const navigate = useNavigate();

  const [projectId, setProjectId] = useState(null);
  const [gaamName, setGaamName] = useState("");
  const [workSpot, setWorkSpot] = useState({
    gaam: "",
    taluka: "",
    district: "",
  });
  const [records, setRecords] = useState([]);

  // Survey Completion Modal States
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState(false);
  const [completionDate, setCompletionDate] = useState("");
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [completingSurvey, setCompletingSurvey] = useState(false);

  useEffect(() => {
    const fetchRecords = async () => {
      let project = null;

      try {
        fetch(`${await apiPath()}/api/work/${user.id}`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        })
          .then((res) => res.json())
          .then(async (data) => {
            setProjectId(data?.work?._id);
            project = data?.work?._id;

            // spot.gaam સેવ કરો (string અથવા object બંને હેન્ડલ થશે)
            const rawSpot = data?.work?.spot;
            const parsedSpot =
              typeof rawSpot === "string"
                ? (() => {
                    try {
                      return JSON.parse(rawSpot);
                    } catch {
                      return {};
                    }
                  })()
                : rawSpot || {};
            setGaamName(parsedSpot?.gaam || "");
            setWorkSpot({
              gaam: parsedSpot?.gaam || "",
              taluka: parsedSpot?.taluka || "",
              district: parsedSpot?.district || "",
            });

            const response = await fetch(
              `${await apiPath()}/api/sheet?workId=${projectId || project}`,
            );
            if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`);
            }
            const result = await response.json();
            setRecords(result.data);
          });
      } catch (err) {
        console.log(err);
        return;
      }
    };

    fetchRecords();
  }, []);

  // સરકારી મિલ્ક્ત માટે 27 પ્રી-સેટ સૂચનો (ખાલી જગ્યામાં spot.gaam ઓટો-ફિલ થશે)
  const getSarkariMilkatSuggestions = (gaamName = "") => {
    const gaam = String(gaamName || "").trim();
    const withGaam = (prefix) =>
      gaam ? `${prefix} ${gaam} - સરકારી` : `${prefix} - સરકારી`;

    return [
      "ટાંકી ચોરસ - સરકારી",
      "ટાંકી ગોળ - સરકારી",
      "ટાંકો ઉંચો ઓવર હેડ ટેન્ક - સરકારી",
      "બોર પાણીનો - સરકારી",
      "સેગ્રીગેશન કમ્પોસ્ટપીટ કચરા રૂમ - સરકારી",
      "અવેડો - સરકારી",
      "કોમ્યુનિટી હોલ - સરકારી",
      "સ્નાનઘાટ - સરકારી",
      withGaam("ગ્રામ પંચાયત કચેરી"),
      "આંગણવાડી કોર્ડ નં. _ - સરકારી",
      withGaam("પ્રાથમિક શાળા"),
      withGaam("બસ સ્ટેન્ડ"),
      "ક્વાર્ટર - સરકારી",
      "દવાખાનું આરોગ્ય કેન્દ્ર (PHC) - સરકારી",
      "બગીચો પંચવટી - સરકારી",
      "ગોડાઉન - સરકારી",
      "સંપ ભૂગર્ભ ટાંકો - સરકારી",
      "કુવો - સરકારી",
      "મશીનરી રૂમ - સરકારી",
      "સ્ટેન્ડ પોસ્ટ ઓટા વાળા નળ - સરકારી",
      withGaam("રેલવે સ્ટેશન"),
      "ડંકી હેન્ડપમ્પ - સરકારી",
      "કમ્પાઉન્ડ વોલ - સરકારી",
      withGaam("પોલીસ સ્ટેશન"),
      withGaam("રેસ્ટ હાઉસ / વિશ્રામ ગૃહ"),
      "મૂત્રાલય યુરિનલ બ્લોક - સરકારી",
      "શૌચાલય - સરકારી",
    ];
  };

  const getDharmikSthalSuggestions = () => [
    "મંદિર _, ધાર્મિક સ્થળ",
    "મઢ _, ધાર્મિક સ્થળ",
    "સ્મશાન _, ધાર્મિક સ્થળ",
    "મઢુલી બજરંગ દાસબાપાની _, ધાર્મિક સ્થળ",
    "આશ્રમ _, ધાર્મિક સ્થળ",
    "દરગાહ _, ધાર્મિક સ્થળ",
    "મસ્જિદ _, ધાર્મિક સ્થળ",
    "ઈદગાહ મસ્જિદ _, ધાર્મિક સ્થળ",
    "કબ્રસ્તાન _, ધાર્મિક સ્થળ",
    "મદ્રેસા _, ધાર્મિક સ્થળ",
    "દેરાસર _, ધાર્મિક સ્થળ",
    "ગૌશાળા ટ્રસ્ટ ",
    "ઉપાશ્રય _, ધાર્મિક સ્થળ",
    "જિનાલય _, ધાર્મિક સ્થળ",
  ];

  const getLokfalaMilkatSuggestions = () => [
    "ચબૂતરો _, લોકફાળા ગામની જાહેર મિલ્કત",
    "ગેટ પ્રવેશદ્વાર _, લોકફાળા ગામની જાહેર મિલ્કત",
    "પુતળુ સ્મારક પ્રતિમા _, લોકફાળા ગામની જાહેર મિલ્કત",
    "સ્મારક, પ્રતિમા, મૂર્તિ, _, લોકફાળા ગામની જાહેર મિલ્કત",
    "રાઉન્ડ બાંધકામ સર્કલ _, લોકફાળા ગામની જાહેર મિલ્કત",
  ];

  const FACTORY_CATEGORY_VALUES = [
    "કારખાના - ઇન્ડસ્ટ્રીજ઼",
    "કારખાના - ઇન્ડસ્ટ્રીજ",
  ];

  const FACTORY_PLOT_SUBTYPES = [
    "પ્લોટ - ખાનગી",
    "પ્લોટ ફરતી દિવાલ - ખાનગી",

    "ખુલ્લી જગ્યા - ખાનગી",
    "ખુલ્લો પ્લોટ - ખાનગી",

    "ખુલ્લી જગ્યા ફરતી દિવાલ - ખાનગી",
    "ખુલ્લો પ્લોટ ફરતી દિવાલ - ખાનગી",
  ];

  // --- Utility to convert Gujarati to English Digits ---
  const convertGujaratiToEnglishDigits = (input) => {
    const gujaratiDigits = "૦૧૨૩૪૫૬૭૮૯";
    const englishDigits = "0123456789";

    return input.replace(
      /[૦૧૨૩૪૫૬૭૮૯]/g,
      (char) => englishDigits[gujaratiDigits.indexOf(char)],
    );
  };
  // ----------------------------------------------------

  // 1. STATE INITIALIZATION - Check Local Storage for non-edit mode
  const [formData, setFormData] = useState(() => {
    if (isEditMode) {
      return initialFormData(user); // Use initial state for edit mode
    }

    // Try to load from localStorage
    // const savedFormData = localStorage.getItem(FORM_DATA_KEY);
    // if (savedFormData) {
    //   try {
    //     const parsedData = JSON.parse(savedFormData);
    //     // Ensure survayor data is updated with the current user
    //     return {
    //       ...parsedData,
    //       survayor: { id: user?.id, name: user?.name, time: new Date() },
    //     };
    //   } catch (e) {
    //     console.error("Failed to parse saved form data:", e);
    //     return initialFormData(user);
    //   }
    // }
    return initialFormData(user);
  });

  const [floors, setFloors] = useState(() => {
    if (isEditMode) {
      return initialFloorsState; // Use initial state for edit mode
    }

    // Try to load from localStorage
    // const savedFloorsData = localStorage.getItem(FLOORS_DATA_KEY);
    // if (savedFloorsData) {
    //   try {
    //     const parsedData = JSON.parse(savedFloorsData);
    //     return parsedData;
    //   } catch (e) {
    //     console.error("Failed to parse saved floors data:", e);
    //     return initialFloorsState;
    //   }
    // }

    return [
      {
        floorType: "ગ્રાઉન્ડ ફ્લોર",
        roomDetails: [
          {
            type: "",
            roomHallShopGodown: "",
            slabRooms: "",
            tinRooms: "",
            woodenRooms: "",
            tileRooms: "",
          },
        ],
      },
    ];
  });

  console.log(floors);

  const [areas, setAreas] = useState([]);
  const [areasLoading, setAreasLoading] = useState(true);
  const [areasError, setAreasError] = useState(null);
  const [formLoading, setFormLoading] = useState(true);
  const [formError, setFormError] = useState(null);

  const [imageAkarni, setImageAkarni] = useState(false);
  const [ptvPlot, setPtvPlot] = useState(false);
  const [govPlot, setGovPlot] = useState(false);
  const [isMobile, setMobileShow] = useState(false);
  const [isManualHouseTax, setIsManualHouseTax] = useState(false);

  // 2. AUTO-SAVE EFFECT - Save formData and floors to localStorage on change
  useEffect(() => {
    if (!isEditMode) {
      // Save formData
      localStorage.setItem(FORM_DATA_KEY, JSON.stringify(formData));
      // Save floors
      localStorage.setItem(FLOORS_DATA_KEY, JSON.stringify(floors));
    }
  }, [formData, floors, isEditMode]);
  // ----------------------------------------------------

  const handleChange = (e) => {
    const { name, value, checked } = e.target;
    const englishValue = convertGujaratiToEnglishDigits(value);

    // handleChange માં houseCategory બ્લોકની અંદર:
    if (name === "houseCategory") {
      if (value.includes("પ્લોટ")) setFloors([]);

      if (!FACTORY_CATEGORY_VALUES.includes(value)) {
        setFloors((prevFloors) =>
          prevFloors.map((floor) => ({
            ...floor,
            roomDetails: (floor.roomDetails || []).map((room) =>
              room.type === "પ્લોટ"
                ? { ...room, type: "", roomHallShopGodown: "" }
                : room,
            ),
          })),
        );
      }

      if (value.includes("સરકારી સહાય આવાસ")) {
        setFormData((prevData) => ({
          ...prevData,
          propertyNameOnRecord: "સરકારી સહાય આવાસ",
          [name]: value,
        }));
        return;
      }

      if (AUTO_SYNC_NAME_CATEGORIES.includes(value)) {
        setFormData((prevData) => ({
          ...prevData,
          [name]: value,
          propertyNameOnRecord: prevData.ownerName || "",
        }));
        return;
      }
    }

    // Handle Checkbox for landArea
    if (name === "landArea") {
      if (checked === true) {
        setFloors((prev) => [
          ...prev,
          {
            floorType: "ફળિયું",
            roomDetails: [
              {
                type: "",
                roomHallShopGodown: "",
                slabRooms: "",
                tinRooms: "",
                woodenRooms: "",
                tileRooms: "",
                description: "",
              },
            ],
          },
        ]);
      } else {
        // delete floor with type == ફળિયું
        setFloors(floors.filter((floor) => floor.floorType !== "ફળિયું"));
      }

      setFormData((prev) => ({
        ...prev,
        [name]: checked,
      }));

      return;
    }

    if (name === "bp") {
      if (checked === true) {
        setFormData((prev) => ({
          ...prev,
          remarks: `બિ.પ. ${prev?.remarks}`?.trim(),
        }));
      } else {
        setFormData((prev) => ({
          ...prev,
          remarks: `${prev?.remarks.replace("બિ.પ.", "")}`?.trim(),
        }));
      }

      setFormData((prev) => ({
        ...prev,
        [name]: checked,
      }));

      return;
    }

    // Generic checkbox handler
    if (name === "isNew") {
      setFormData((prev) => ({
        ...prev,
        [name]: checked,
      }));
      return;
    }

    setFormData((prevData) => ({
      ...prevData,
      [name]: englishValue,
      ...(name === "ownerName" &&
      AUTO_SYNC_NAME_CATEGORIES.includes(prevData.houseCategory)
        ? { propertyNameOnRecord: englishValue }
        : {}),
    }));
  };

  const handleFloorChange = (index, e) => {
    const { name, value } = e.target;
    const englishValue = convertGujaratiToEnglishDigits(value);

    const updatedFloors = floors.map((floor, i) =>
      i === index ? { ...floor, [name]: englishValue } : floor,
    );
    setFloors(updatedFloors);
  };

  const handleRoomDetailsChange = (floorIndex, roomIndex, e) => {
    const { name, value } = e.target;

    const processedValue =
      name !== "roomHallShopGodown" && name !== "type"
        ? convertGujaratiToEnglishDigits(value)
        : value;

    setFloors((prevFloors) => {
      const newFloors = [...prevFloors];
      const currentRoom = newFloors[floorIndex].roomDetails[roomIndex];

      if (name === "type") {
        if (processedValue === "પ્લોટ") {
          newFloors[floorIndex].roomDetails[roomIndex] = {
            ...currentRoom,
            type: "પ્લોટ",
            slabRooms: "",
            tinRooms: "",
            woodenRooms: "",
            tileRooms: "",
            roomHallShopGodown: "",
          };
        } else {
          // Agar pehle પ્લોટ tha aur ab પાકા/કાચા kiya toh subtype reset karo
          newFloors[floorIndex].roomDetails[roomIndex] = {
            ...currentRoom,
            type: processedValue,
            roomHallShopGodown:
              currentRoom.type === "પ્લોટ"
                ? ""
                : currentRoom.roomHallShopGodown,
          };
        }
        return newFloors;
      }

      newFloors[floorIndex].roomDetails[roomIndex] = {
        ...currentRoom,
        [name]: processedValue,
      };
      return newFloors;
    });
  };

  const addFloor = () => {
    setFloors((prevFloors) => {
      const usedFloorTypes = prevFloors
        .filter((f) => f.floorType && f.floorType !== "ફળિયું")
        .map((f) => f.floorType);

      const usedIndices = usedFloorTypes
        .map((type) => FLOOR_OPTIONS.findIndex((opt) => opt.value === type))
        .filter((idx) => idx !== -1);

      let nextFloorType = "";
      if (usedIndices.length === 0) {
        nextFloorType = FLOOR_OPTIONS[0].value; // ગ્રાઉન્ડ ફ્લોર
      } else {
        const maxIdx = Math.max(...usedIndices);
        const nextAfterMax = FLOOR_OPTIONS.slice(maxIdx + 1).find(
          (opt) => !usedFloorTypes.includes(opt.value),
        );
        const firstUnused = FLOOR_OPTIONS.find(
          (opt) => !usedFloorTypes.includes(opt.value),
        );
        nextFloorType = nextAfterMax?.value || firstUnused?.value || "";
      }

      if (!nextFloorType) return prevFloors;

      return [
        ...prevFloors,
        {
          floorType: nextFloorType,
          roomDetails: [
            {
              type: "",
              roomHallShopGodown: "",
              slabRooms: "",
              tinRooms: "",
              woodenRooms: "",
              tileRooms: "",
              description: "",
            },
          ],
        },
      ];
    });
  };

  const addRoomDetails = (floorIndex) => {
    setFloors((prevFloors) => {
      const newFloors = [...prevFloors];
      newFloors[floorIndex].roomDetails.push({
        type: "",
        roomHallShopGodown: "",
        slabRooms: "",
        tinRooms: "",
        woodenRooms: "",
        tileRooms: "",
        description: "",
      });
      return newFloors;
    });
  };

  const handleFloorTypeChange = (floorIndex, e) => {
    const { value } = e.target;
    setFloors((prevFloors) => {
      const newFloors = [...prevFloors];
      const currentFloor = newFloors[floorIndex];

      // Ground Floor ke alawa kisi aur floor par "પ્લોટ" allowed nahi hai
      const updatedRoomDetails =
        value !== "ગ્રાઉન્ડ ફ્લોર"
          ? (currentFloor.roomDetails || []).map((room) =>
              room.type === "પ્લોટ"
                ? { ...room, type: "", roomHallShopGodown: "" }
                : room,
            )
          : currentFloor.roomDetails;

      newFloors[floorIndex] = {
        ...currentFloor,
        floorType: value,
        roomDetails: updatedRoomDetails,
      };
      return newFloors;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError(null);

    // Update time just before submission
    const finalFormData = {
      ...formData,
      survayor: { ...formData.survayor, time: new Date() },
      floors: floors,
      workId: projectId,
    };

    try {
      const method = isEditMode ? "PUT" : "POST";
      const endpoint = isEditMode
        ? `${await apiPath()}/api/sheet/${id}`
        : `${await apiPath()}/api/sheet/add`;

      const response = await fetch(endpoint, {
        method: method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(finalFormData),
      });

      const result = await response.json();

      if (response.ok) {
        console.log("Success:", result.message);
        alert(`Entry ${isEditMode ? "Updated" : "Saved"} ✅`);
        navigate("/report");

        // 3. CLEAR LOCAL STORAGE ON SUCCESSFUL SUBMISSION (Only for new submissions)
        if (!isEditMode) {
          localStorage.removeItem(FORM_DATA_KEY);
          localStorage.removeItem(FLOORS_DATA_KEY);
        }

        // Reset form for a *new* submission
        if (!isEditMode) {
          setFormData(initialFormData(user));
          setFloors(initialFloorsState);
          // Re-fetch index after successful submission
          fetchIndex();
        }
      } else {
        console.error("Error submitting form:", result.message);
        setFormError(
          `ફોર્મ ${isEditMode ? "અપડેટ" : "સબમિટ"} કરવામાં ભૂલ: ${
            result.message
          }`,
        );
      }
    } catch (error) {
      console.error("Network error or unexpected issue:", error);
      setFormError("નેટવર્ક ભૂલ અથવા અણધારી સમસ્યા આવી.");
    } finally {
      setFormLoading(false);
    }
  };

  // Effect to load existing data if in edit mode (No Change Needed Here)
  useEffect(() => {
    const fetchRecordForEdit = async () => {
      if (!isEditMode || !id || !projectId) return;

      setFormLoading(true);
      setFormError(null);
      try {
        const response = await fetch(
          `${await apiPath()}/api/sheet/${id}?workId=${projectId}`,
        );
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const result = await response.json();

        const record = result.data;

        if (record) {
          const isLandArea = () => {
            try {
              return JSON.parse(record[15] || "[]").some(
                (floor) => floor?.floorType === "ફળિયું",
              );
            } catch {
              return false;
            }
          };

          // Populate formData
          setFormData({
            serialNumber: record[0] || "",
            areaName: record[1] || "",
            propertyNumber: record[2] || "",
            ownerName: record[3] || "",
            occName: record[4] || "",
            oldPropertyNumber: record[5] || "",
            mobileNumber: record[6] || "",
            propertyNameOnRecord: record[7] || "",
            houseCategory: record[8] || "",
            kitchenCount: Number(record[9]) || 0,
            bathroomCount: Number(record[10]) || 0,
            verandaCount: Number(record[11]) || 0,
            tapCount: Number(record[12]) || 0,
            toiletCount: Number(record[13]) || 0,
            remarks: record[14] || "",
            propertyPrice: record[19] || "",

            landArea: isLandArea(),
            bp: record[14]?.includes("બિ.પ.") ? true : false,

            survayor: { id: user?.id, name: user?.name, time: new Date() }, // Update survayor data on load

            img1: JSON.parse(record[26] || "[]")[0] || "",
            img2: JSON.parse(record[26] || "[]")[1] || "",
            img3: JSON.parse(record[26] || "[]")[2] || "",

            isNew:
              record[27] === true ||
              record[27] === "true" ||
              record[27] === "TRUE",
          });

          // Populate floors, parsing JSON if necessary
          if (record[15]) {
            try {
              const parsedFloors = JSON.parse(record[15]);
              setFloors(parsedFloors);
            } catch (jsonError) {
              console.error("Error parsing floors JSON:", jsonError);
              setFloors(initialFloorsState);
            }
          } else {
            setFloors(initialFloorsState);
          }
        } else {
          setFormError("રેકોર્ડ મળ્યો નથી.");
        }
      } catch (err) {
        console.error("Error fetching record for edit:", err);
        setFormError("રેકોર્ડ લાવવામાં નિષ્ફળ.");
      } finally {
        setFormLoading(false);
      }
    };

    fetchRecordForEdit();
  }, [id, isEditMode, user?.id, user?.name, projectId]);

  // Effect for loading areas and Image Mode (No Change Needed Here)
  const fetchAreas = async () => {
    setFormLoading(true);
    setAreasLoading(true);
    setAreasError(null);

    try {
      if (!projectId) return;

      const response = await fetch(
        `${await apiPath()}/api/sheet/areas?workId=${projectId}`,
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      setAreas(result.data);
    } catch (err) {
      console.error("Error fetching areas:", err);
      setAreasError("વિસ્તારો લાવવામાં નિષ્ફળ.");
    } finally {
      setAreasLoading(false);
      setFormLoading(false);
    }
  };

  useEffect(() => {
    fetchAreas();
  }, [projectId]);

  console.log(formData);

  const fetchIndex = async () => {
    try {
      setFormLoading(true);
      if (!projectId) return;

      const response = await fetch(
        `${await apiPath()}/api/sheet?workId=${projectId}`,
      );
      console.log(response);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const result = await response.json();

      const data = result?.data;
      if (!Array.isArray(data) || data?.length === 0) {
        setFormData((prevData) => ({
          ...prevData,
          serialNumber: 1,
          propertyNumber: 1,
          areaName: "",
        }));
        return;
      }

      console.log(data || "No data found");

      // Set new serial number
      setFormData((prevData) => ({
        ...prevData,
        serialNumber: Number(data[data?.length - 1][0]) + 1 || "1",
        propertyNumber: Number(data[data?.length - 1][0]) + 1 || "1",
        areaName: data[data?.length - 1][1] || "",
      }));
    } catch (err) {
      console.error("Error fetching records:", err);
    } finally {
      setFormLoading(false);
    }
  };

  useEffect(() => {
    // Only fetch index if not in edit mode AND not already loaded from local storage
    if (!isEditMode) {
      fetchIndex();
    }
  }, [isEditMode, projectId]);

  // The rest of the component logic (deleteFloor, deleteRoomDetails, fetchImageMode, and render)
  // remains largely the same, but include the necessary imports and functions.

  const deleteFloor = (floorIndex) => {
    if (!window.confirm("Sure to Delete!")) return;

    setFloors((prevFloors) => prevFloors.filter((_, i) => i !== floorIndex));
  };

  const deleteRoomDetails = (floorIndex, roomIndex) => {
    if (!window.confirm("Sure to Delete!")) return;

    setFloors((prevFloors) => {
      const newFloors = [...prevFloors]; // Create a shallow copy of the floors array
      const newRoomDetails = newFloors[floorIndex].roomDetails.filter(
        (_, i) => i !== roomIndex,
      );
      newFloors[floorIndex] = {
        ...newFloors[floorIndex], // Copy the rest of the floor data
        roomDetails: newRoomDetails, // Update the roomDetails array
      };
      return newFloors;
    });
  };

  // Original fetchImageMode logic
  useEffect(() => {
    const fetchImageMode = async () => {
      try {
        const res = await fetch(
          `${await apiPath()}/api/valuation/getImageMode/${user.id}?workId=${projectId}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          },
        );
        const data = await res.json();

        console.log("Image Mode: ", data);
        setImageAkarni(data?.isImage);
        setPtvPlot(data?.isPtvPlot);
        setGovPlot(data?.isGovPlot);
        setMobileShow(data?.isMobile || false);
        setIsManualHouseTax(data?.isManualHouseTax === true);
      } catch (err) {
        console.log("Image Catched", err);
        setImageAkarni(false);
        setMobileShow(true);
      }
    };

    if (user?.id) {
      // Only run if user ID is available
      fetchImageMode();
    }
  }, [user?.id, projectId]);

  // Checkbox states
  const [visibility, setVisibility] = useState({
    showPropertyName: true,
    showOccName: true,
  });

  // Load from localStorage
  useEffect(() => {
    if (isEditMode) {
      setVisibility({
        showPropertyName: true,
        showOccName: true,
      });
      return;
    }

    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);

    if (saved) {
      setVisibility(JSON.parse(saved));
    }
  }, []);

  const [showSuggestions, setShowSuggestions] = useState(false);

  const categorySuggestionConfig =
    formData.houseCategory === "સરકારી મિલ્ક્ત"
      ? {
          title: "સરકારી મિલ્ક્ત સૂચનો",
          list: getSarkariMilkatSuggestions(gaamName),
        }
      : formData.houseCategory === "ધાર્મિક સ્થળ"
        ? {
            title: "ધાર્મિક સ્થળ સૂચનો",
            list: getDharmikSthalSuggestions(),
          }
        : formData.houseCategory === "લોકફાળાની જાહેર મિલ્કત"
          ? {
              title: "લોકફાળાની જાહેર મિલ્કત સૂચનો",
              list: getLokfalaMilkatSuggestions(),
            }
          : null;

  const filteredCategorySuggestions = categorySuggestionConfig
    ? categorySuggestionConfig.list.filter((item) => {
        const q = String(formData.ownerName || "")
          .trim()
          .toLowerCase();
        if (!q) return true;
        return item.toLowerCase().includes(q);
      })
    : [];

  const isFactoryCategory = FACTORY_CATEGORY_VALUES.includes(
    formData.houseCategory,
  );

  const basePropertyDescription = buildPropertyDescription({
    ...formData,
    floors,
  });

  const isAutoSyncNameCategory = AUTO_SYNC_NAME_CATEGORIES.includes(
    formData.houseCategory,
  );

  const propNameTrimmed = (formData.propertyNameOnRecord || "").trim();

  const livePropertyDescription = (
    isAutoSyncNameCategory
      ? [propNameTrimmed, basePropertyDescription]
      : [basePropertyDescription, propNameTrimmed]
  )
    .filter(Boolean)
    .join(", ");
  const allFloorsAdded = FLOOR_OPTIONS.every((opt) =>
    floors.some((f) => f.floorType === opt.value),
  );

  // Records me se sabse pehli (b) aur sabse aakhri (c) property ki date nikalo
  const { firstPropertyDate, lastPropertyDate } = (() => {
    const validDates = (records || [])
      .map((rec) => toYyyyMmDd(rec?.[17]) || toYyyyMmDd(rec?.[18]))
      .filter(Boolean)
      .sort(); // YYYY-MM-DD lexicographical sort = chronological sort

    const today = toYyyyMmDd(new Date());
    return {
      firstPropertyDate: validDates[0] || today,
      lastPropertyDate: validDates[validDates.length - 1] || today,
    };
  })();

  const handleOpenCompleteModal = () => {
    if (!projectId) {
      alert("પ્રોજેક્ટ લોડ થઈ રહ્યો છે, કૃપા કરીને થોડી રાહ જુઓ.");
      return;
    }
    setCompletionDate(lastPropertyDate);
    setConfirmChecked(false);
    setIsCompleteModalOpen(true);
  };

  const handleCompleteSurveySubmit = async (e) => {
    e.preventDefault();

    if (!completionDate) {
      alert("કૃપા કરીને સર્વે પૂર્ણ તારીખ પસંદ કરો.");
      return;
    }

    if (lastPropertyDate && completionDate < lastPropertyDate) {
      alert(
        `પૂર્ણ તારીખ છેલ્લી એન્ટ્રીની તારીખ (${formatDisplayDate(lastPropertyDate)}) થી ઓછી ન હોઈ શકે!`,
      );
      return;
    }

    if (!confirmChecked) {
      alert("સબમિટ કરતા પહેલા કન્ફર્મ ચેકબોક્સ ટીક કરો.");
      return;
    }

    const ok = window.confirm(
      `શું તમે ખરેખર "${workSpot.gaam}" નો સર્વે (કુલ ${records?.length || 0} મિલકત, તા. ${formatDisplayDate(completionDate)}) પૂર્ણ તરીકે સબમિટ કરવા માંગો છો?`,
    );
    if (!ok) return;

    setCompletingSurvey(true);
    try {
      const response = await fetch(
        `${await apiPath()}/api/valuation/complete-survey/${projectId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({
            startDate: firstPropertyDate,
            completionDate,
          }),
        },
      );

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result?.error || result?.message || "Update failed");
      }

      alert("સર્વે કામ પૂર્ણ તરીકે સફળતાપૂર્વક સબમિટ થઈ ગયું ✅");
      setIsCompleteModalOpen(false);
    } catch (err) {
      console.error("Complete survey error:", err);
      alert(`ભૂલ આવી: ${err.message}`);
    } finally {
      setCompletingSurvey(false);
    }
  };

  // --- Render (Omitted for brevity, as it's the same) ---
  return (
    <div className="form-container">
      {/* Added margin for sidebar */}

      <div className="form-container" style={{ position: "relative" }}>
        {/* Top-Right Corner Small Survey Complete Button (Sirf Add mode me) */}
        {!isEditMode && (
          <button
            type="button"
            onClick={handleOpenCompleteModal}
            style={{
              position: "fixed",
              top: "12px",
              right: "12px",
              padding: "6px 12px",
              fontSize: "12px",
              fontWeight: "700",
              background: "#16a34a",
              color: "#ffffff",
              borderRadius: "8px",
              border: "none",
              boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
              cursor: "pointer",
              zIndex: 40,
            }}
          >
            ✓ સર્વે પૂર્ણ
          </button>
        )}

        {/* ...aapka baaki existing form JSX same rahega... */}

        {/* Survey Completion Confirmation Modal */}
        {isCompleteModalOpen && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0, 0, 0, 0.55)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
              zIndex: 1000,
            }}
          >
            <div
              style={{
                background: "#ffffff",
                borderRadius: "12px",
                width: "100%",
                maxWidth: "430px",
                padding: "20px",
                boxShadow: "0 10px 30px rgba(0, 0, 0, 0.25)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: "1px solid #e5e7eb",
                  paddingBottom: "10px",
                  marginBottom: "14px",
                }}
              >
                <h2
                  style={{
                    fontSize: "18px",
                    fontWeight: "800",
                    color: "#111827",
                    margin: 0,
                  }}
                >
                  સર્વે કામ પૂર્ણ સબમિટ કરો
                </h2>
                <button
                  type="button"
                  onClick={() => setIsCompleteModalOpen(false)}
                  style={{
                    background: "transparent",
                    border: "none",
                    fontSize: "20px",
                    fontWeight: "700",
                    cursor: "pointer",
                    color: "#6b7280",
                  }}
                >
                  ✕
                </button>
              </div>

              {/* Spot & Summary Info */}
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  padding: "12px",
                  marginBottom: "14px",
                  fontSize: "14px",
                  lineHeight: "1.7",
                }}
              >
                <div>
                  <b>ગામ:</b> {workSpot.gaam || "—"}
                </div>
                <div>
                  <b>તાલુકો:</b> {workSpot.taluka || "—"}
                </div>
                <div>
                  <b>જિલ્લો:</b> {workSpot.district || "—"}
                </div>
                <div
                  style={{
                    marginTop: "6px",
                    paddingTop: "6px",
                    borderTop: "1px dashed #cbd5e1",
                    color: "#1d4ed8",
                    fontWeight: "700",
                  }}
                >
                  કુલ સર્વે પૂર્ણ મિલકત: {records?.length || 0}
                </div>
                <div style={{ fontSize: "12.5px", color: "#475569" }}>
                  સર્વે શરૂ તારીખ (પ્રથમ એન્ટ્રી):{" "}
                  <b>{formatDisplayDate(firstPropertyDate)}</b>
                </div>
                <div style={{ fontSize: "12.5px", color: "#475569" }}>
                  છેલ્લી મિલકત એન્ટ્રી તારીખ:{" "}
                  <b>{formatDisplayDate(lastPropertyDate)}</b>
                </div>
              </div>

              <form onSubmit={handleCompleteSurveySubmit}>
                {/* Completion Date Input (Min locked to lastPropertyDate) */}
                <div style={{ marginBottom: "14px" }}>
                  <label
                    htmlFor="surveyCompletionDate"
                    style={{
                      display: "block",
                      fontSize: "13.5px",
                      fontWeight: "700",
                      color: "#1f2937",
                      marginBottom: "6px",
                    }}
                  >
                    સર્વે પૂર્ણ તારીખ *
                  </label>
                  <input
                    id="surveyCompletionDate"
                    type="date"
                    value={completionDate}
                    min={lastPropertyDate}
                    onChange={(e) => setCompletionDate(e.target.value)}
                    required
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      border: "1.5px solid #94a3b8",
                      borderRadius: "8px",
                      fontSize: "14px",
                    }}
                  />
                  {/* <p
                    style={{
                      fontSize: "11.5px",
                      color: "#dc2626",
                      marginTop: "4px",
                    }}
                  >
                    નોંધ: છેલ્લી એન્ટ્રીની તારીખ (
                    {formatDisplayDate(lastPropertyDate)}) પહેલાંની તારીખ પસંદ
                    નહીં થાય.
                  </p> */}
                </div>

                {/* Confirmation Checkbox */}
                <label
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "8px",
                    fontSize: "13px",
                    color: "#111827",
                    marginBottom: "16px",
                    cursor: "pointer",
                    userSelect: "none",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={confirmChecked}
                    onChange={(e) => setConfirmChecked(e.target.checked)}
                    style={{ width: "16px", height: "16px", marginTop: "2px" }}
                  />
                  <span>
                    હું ખાતરી આપું છું કે આ ગામની તમામ ({records?.length || 0})
                    મિલકતોનો સર્વે પૂર્ણ થઈ ગયો છે.
                  </span>
                </label>

                {/* Modal Buttons */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "10px",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setIsCompleteModalOpen(false)}
                    disabled={completingSurvey}
                    style={{
                      padding: "8px 14px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#f1f5f9",
                      color: "#334155",
                      fontWeight: "600",
                      cursor: "pointer",
                    }}
                  >
                    રદ કરો
                  </button>
                  <button
                    type="submit"
                    disabled={completingSurvey || !confirmChecked}
                    style={{
                      padding: "8px 16px",
                      borderRadius: "8px",
                      border: "none",
                      background:
                        completingSurvey || !confirmChecked
                          ? "#86efac"
                          : "#16a34a",
                      color: "#ffffff",
                      fontWeight: "700",
                      cursor:
                        completingSurvey || !confirmChecked
                          ? "not-allowed"
                          : "pointer",
                    }}
                  >
                    {completingSurvey
                      ? "સબમિટ થઈ રહ્યું છે..."
                      : "કન્ફર્મ અને સબમિટ"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      <h1 className="text-3xl font-bold text-center text-gray-800 mb-2">
        સર્વે ફોર્મ {isEditMode ? "(સંપાદિત કરો)" : "(નવી મિલકત)"}
      </h1>

      <WorkSpot />

      {formLoading && (
        <div className="text-center text-blue-600 text-lg mb-4">
          {isEditMode ? "Loading..." : "Submitting..."}
        </div>
      )}

      {formError && (
        <div className="text-center text-red-600 text-lg mb-4">{formError}</div>
      )}
      <form onSubmit={handleSubmit} style={{ paddingBottom: "150px" }}>
        <div className="form-field" style={{ display: "flex", gap: "20px" }}>
          <label
            className="form-label"
            htmlFor="isNew"
            style={{ textWrap: "nowrap", userSelect: "none" }}
          >
            નવી મિલકત ?
          </label>

          <input
            type="checkbox"
            id="isNew"
            name="isNew"
            className="form-input"
            value={formData.isNew}
            onChange={handleChange}
            checked={formData.isNew}
            style={{ width: "20px" }}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
          <div className="grid grid-cols-3 md:grid-cols-3 gap-x-2">
            {/* Field 1: અનું ક્રમાંક */}
            <div className="form-field">
              <label
                htmlFor="serialNumber"
                className="form-label"
                style={{ fontSize: "14px", whiteSpace: "nowrap" }}
              >
                1. અનું ક્રમાંક*
              </label>
              <input
                type="number"
                id="serialNumber"
                name="serialNumber"
                className="form-input"
                placeholder="દા.ત. 001"
                value={Number(formData.serialNumber)}
                onChange={handleChange}
                required
                // disabled={isEditMode}
                style={{ maxWidth: "80px" }}
                maxLength="5"
                disabled="disabled"
              />
            </div>

            {/* Field 2: મિલ્કત ક્રમાંક */}
            <div className="form-field">
              <label
                htmlFor="propertyNumber"
                className="form-label"
                style={{ fontSize: "14px", whiteSpace: "nowrap" }}
              >
                2. મિલ્કત ક્રમાંક*
              </label>
              <input
                type="number"
                id="propertyNumber"
                name="propertyNumber"
                className="form-input"
                placeholder="દા.ત. P12345"
                value={Number(formData.propertyNumber)}
                onChange={handleChange}
                required
                style={{ maxWidth: "80px" }}
                maxLength="5"
              />
            </div>

            {/* Field 3: જુનો મિલકત નંબર */}
            <div className="form-field">
              <label
                htmlFor="oldPropertyNumber"
                className="form-label"
                style={{ fontSize: "14px", whiteSpace: "nowrap" }}
              >
                3. જુનો મિલકત નંબર
              </label>
              <input
                type="number"
                id="oldPropertyNumber"
                name="oldPropertyNumber"
                className="form-input"
                placeholder="જો હોય તો દાખલ કરો"
                value={formData.oldPropertyNumber}
                onChange={handleChange}
                style={{ maxWidth: "80px" }}
                maxLength="5"
              />
            </div>
          </div>

          {/* Field 4: વિસ્તારનું નામ (હવે select dropdown) */}
          <div className="form-field">
            <label htmlFor="areaName" className="form-label">
              4. વિસ્તારનું નામ *
            </label>
            {areasLoading ? (
              <select className="form-select" disabled>
                <option>વિસ્તારો લોડ થઈ રહ્યા છે...</option>
              </select>
            ) : areasError ? (
              <select className="form-select" disabled>
                <option>વિસ્તારો લોડ કરવામાં ભૂલ</option>
              </select>
            ) : (
              <select
                id="areaName"
                name="areaName"
                className="form-select"
                value={formData.areaName}
                onChange={handleChange}
                required
              >
                <option value="">વિસ્તાર પસંદ કરો</option>
                {areas?.map((area) => (
                  <option key={area?.id} value={area?.name}>
                    {area?.id}. {area?.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Field 5: મકાન category (હવે Owner Name પહેલાં) */}
          <div className="form-field">
            <label htmlFor="houseCategory" className="form-label">
              5. મકાન category *
            </label>
            <select
              id="houseCategory"
              name="houseCategory"
              className="form-select"
              value={formData.houseCategory}
              onChange={handleChange}
              required
            >
              <option value="">કેટેગરી પસંદ કરો</option>
              <option value="રહેણાંક - મકાન">1. રહેણાંક - મકાન</option>
              <option value="દુકાન">2. દુકાન</option>
              <option value="ધાર્મિક સ્થળ">3. ધાર્મિક સ્થળ</option>
              <option value="સરકારી મિલ્ક્ત">4. સરકારી મિલ્ક્ત</option>
              <option value="પ્રાઈવેટ - સંસ્થાઓ">5. પ્રાઈવેટ - સંસ્થાઓ</option>

              <option
                value="પ્લોટ ખાનગી - ખુલ્લી જગ્યા"
                disabled={ptvPlot === false}
              >
                6. પ્લોટ ખાનગી - ખુલ્લી જગ્યા
              </option>
              <option
                value="પ્લોટ (ફરતી દિવાલ) ખાનગી"
                disabled={ptvPlot === false}
              >
                7. પ્લોટ (ફરતી દિવાલ) ખાનગી
              </option>

              <option value="સરકારી સહાય આવાસ">8. સરકારી સહાય આવાસ</option>

              <option value="લોકફાળાની જાહેર મિલ્કત">
                9. લોકફાળાની જાહેર મિલ્કત
              </option>

              <option
                value="પ્લોટ સરકારી - કોમનપ્લોટ"
                disabled={govPlot === false}
              >
                10. પ્લોટ સરકારી - કોમનપ્લોટ
              </option>
              <option
                value="પ્લોટ (ફરતી દિવાલ) સરકારી"
                disabled={govPlot === false}
              >
                11. પ્લોટ (ફરતી દિવાલ) સરકારી
              </option>

              <option value="કારખાના - ઇન્ડસ્ટ્રીજ઼">
                12. કારખાના - ઇન્ડસ્ટ્રીજ઼
              </option>
              <option value="ટ્રસ્ટ મિલ્કત / NGO">
                13. ટ્રસ્ટ મિલ્કત / NGO
              </option>
              <option value="મંડળી - સેવા સહકારી મંડળી">
                14. મંડળી - સેવા સહકારી મંડળી
              </option>
              <option value="બેંક - સરકારી">15. બેંક - સરકારી</option>
              <option value="બેંક - અર્ધ સરકારી બેંક">
                16. બેંક - અર્ધ સરકારી બેંક
              </option>
              <option value="બેંક - પ્રાઇટ બેંક">17. બેંક - પ્રાઇટ બેંક</option>
              <option value="કોમ્પપ્લેક્ષ">18. કોમ્પપ્લેક્ષ</option>

              <option value="હિરાના કારખાના નાના">
                19. હિરાના કારખાના નાના
              </option>
              <option value="હિરાના કારખાના મોટા">
                20. હિરાના કારખાના મોટા
              </option>
              <option value="મોબાઈલ ટાવર">21. મોબાઈલ ટાવર</option>
              <option value="પેટ્રોલ પંપ, ગેસ પંપ">
                22. પેટ્રોલ પંપ, ગેસ પંપ
              </option>
            </select>
          </div>

          {/* Field 6: માલિકનું નામ (સરકારી મિલ્ક્ત સૂચનો પહેલાં + નોર્મલ Suggestions નીચે) */}
          <div className="form-field" style={{ position: "relative" }}>
            <label htmlFor="ownerName" className="form-label">
              6. માલિકનું નામ *
            </label>

            <input
              type="text"
              id="ownerName"
              name="ownerName"
              className="form-input"
              placeholder="Name Fathername Surname"
              value={formData.ownerName}
              onChange={(e) => {
                handleChange(e);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => {
                setTimeout(() => {
                  setShowSuggestions(false);
                }, 200);
              }}
              autoComplete="off"
              required
            />

            {/* Priority Suggestions: "સરકારી મિલ્ક્ત" અથવા "ધાર્મિક સ્થળ" માટે */}
            {showSuggestions &&
              categorySuggestionConfig &&
              filteredCategorySuggestions.length > 0 && (
                <div
                  style={{
                    border: "1px solid #93c5fd",
                    borderRadius: "8px",
                    background: "#ffffff",
                    maxHeight: "220px",
                    overflowY: "auto",
                    marginTop: "6px",
                    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.12)",
                    position: "relative",
                    zIndex: 60,
                  }}
                >
                  <div
                    style={{
                      padding: "6px 10px",
                      fontSize: "12px",
                      fontWeight: "700",
                      background: "#eff6ff",
                      color: "#1d4ed8",
                      borderBottom: "1px solid #dbeafe",
                      position: "sticky",
                      top: 0,
                    }}
                  >
                    {categorySuggestionConfig.title} (
                    {filteredCategorySuggestions.length})
                  </div>

                  {/* Priority Suggestions item click */}
                  {filteredCategorySuggestions.map((item, idx) => (
                    <div
                      key={idx}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setFormData((prev) => ({
                          ...prev,
                          ownerName: item,
                          ...(AUTO_SYNC_NAME_CATEGORIES.includes(
                            prev.houseCategory,
                          )
                            ? { propertyNameOnRecord: item }
                            : {}),
                        }));
                        setShowSuggestions(false);
                      }}
                      style={{
                        padding: "8px 10px",
                        cursor: "pointer",
                        fontSize: "14px",
                        borderBottom: "1px solid #f3f4f6",
                      }}
                      className="hover:bg-blue-50"
                    >
                      {idx + 1}. {item}
                    </div>
                  ))}
                </div>
              )}

            {/* Normal Owner Suggestions */}
            <Suggestions
              records={records}
              searchText={formData.ownerName}
              visible={showSuggestions}
              onSelect={(name) => {
                setFormData((prev) => ({
                  ...prev,
                  ownerName: name,
                  ...(AUTO_SYNC_NAME_CATEGORIES.includes(prev.houseCategory)
                    ? { propertyNameOnRecord: name }
                    : {}),
                }));
              }}
              onAppend={(text) => {
                setFormData((prev) => ({
                  ...prev,
                  ownerName: text,
                  ...(AUTO_SYNC_NAME_CATEGORIES.includes(prev.houseCategory)
                    ? { propertyNameOnRecord: text }
                    : {}),
                }));
              }}
            />
          </div>

          {/* Field 7: કબ્જેદારનું નામ */}
          <div className="form-field">
            <label htmlFor="occName" className="form-label">
              7. કબ્જેદારનું નામ
            </label>
            <input
              type="text"
              id="occName"
              name="occName"
              list="occNameList"
              className="form-input"
              placeholder="Name Fathername Surname"
              value={formData.occName}
              onChange={handleChange}
              disabled={visibility?.showOccName ? false : true}
            />

            <datalist id="occNameList">
              <option value={formData?.ownerName || ""} />
            </datalist>
          </div>

          {/* Field 8: મોબાઈલ નંબર */}
          {isMobile ? (
            <div className="form-field">
              <label htmlFor="mobileNumber" className="form-label">
                8. મોબાઈલ નંબર (Whatsapp)
              </label>
              <input
                type="number"
                id="mobileNumber"
                name="mobileNumber"
                className="form-input"
                placeholder="9876543210"
                title="કૃપા કરીને 10 અંકનો મોબાઇલ નંબર દાખલ કરો"
                value={Number(formData.mobileNumber || 0) || ""}
                onChange={handleChange}
                style={{ maxWidth: "130px" }}
                maxLength="10"
              />
            </div>
          ) : null}
        </div>

        {/* Field 9: મિલ્ક્ત પર લખેલ નામ મકાન/દુકાન/ કારખાના/ કંપનીનું નામ */}
        <div className="form-field md:col-span-2">
          <label htmlFor="propertyNameOnRecord" className="form-label">
            9. મિલ્ક્ત પર લખેલ નામ મકાન/દુકાન/કારખાના/કંપનીનું નામ
          </label>
          <input
            type="text"
            id="propertyNameOnRecord"
            name="propertyNameOnRecord"
            className="form-input"
            list="propertyNames"
            value={formData.propertyNameOnRecord}
            onChange={handleChange}
            disabled={visibility?.showPropertyName ? false : true}
          />

          <datalist id="propertyNames">
            <option
              value={
                !formData?.houseCategory.includes("પ્લોટ") &&
                !formData?.houseCategory.includes("મકાન")
                  ? formData?.ownerName
                  : ""
              }
            />
          </datalist>
        </div>

        {formData?.houseCategory.includes("પ્લોટ") ? (
          <></>
        ) : (
          <>
            <h2 className="section-title mt-2">10. માળની વિગતો * (વર્ણન)</h2>

            <div id="floorsContainer">
              {floors.map((floor, floorIndex) =>
                floor.floorType === "ફળિયું" ? null : (
                  <div
                    key={floorIndex}
                    className="floor-section mb-6 p-4 border rounded-lg shadow-sm"
                  >
                    <div
                      className="flex justify-between items-center mb-4"
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        width: "100%",
                      }}
                    >
                      <h3
                        className="floor-section-title text-lg font-semibold"
                        style={{
                          display: "flex",
                          flexWrap: "nowrap",
                          justifyContent: "space-between",
                          width: "100%",
                        }}
                      >
                        <span>
                          માળ:{" "}
                          <span className="floor-index">
                            {floor.floorType || `માળ ${floorIndex + 1}`}
                          </span>
                        </span>

                        <button
                          type="button"
                          onClick={() => deleteFloor(floorIndex)}
                          className="delete-button text-red-600 hover:text-red-800"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-6 w-6"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </h3>

                      <div
                        className="form-field mb-4"
                        style={{
                          display: "flex",
                          flexWrap: "nowrap",
                          gap: "15px",
                        }}
                      >
                        <label
                          htmlFor={`floorTypeSelect-${floorIndex}`}
                          className="form-label"
                          style={{ whiteSpace: "nowrap" }}
                        >
                          માળનો પ્રકાર *
                        </label>

                        <select
                          id={`floorTypeSelect-${floorIndex}`}
                          name="floorType"
                          className="form-select w-full p-2 border rounded"
                          value={floor.floorType}
                          onChange={(e) => handleFloorTypeChange(floorIndex, e)}
                          required
                        >
                          <option value="" disabled>
                            માળ પસંદ કરો
                          </option>
                          {FLOOR_OPTIONS.map((opt) => {
                            const isAlreadySelected = floors.some(
                              (f, i) =>
                                i !== floorIndex && f.floorType === opt.value,
                            );
                            return (
                              <option
                                key={opt.value}
                                value={opt.value}
                                disabled={isAlreadySelected}
                              >
                                {opt.label}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    </div>

                    {floor.roomDetails.map((room, roomIndex) => (
                      <div
                        key={roomIndex}
                        className="room-details-section p-4 my-4 bg-gray-50 rounded-md"
                        style={{ background: "#ffd7d3" }}
                      >
                        <div className="flex justify-between items-center mb-3">
                          <h4 className="font-medium text-gray-700">
                            વર્ણન : {roomIndex + 1} *
                          </h4>

                          {floor.roomDetails.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                deleteRoomDetails(floorIndex, roomIndex)
                              }
                              className="delete-button text-red-600 hover:text-red-800"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-5 w-5"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                                  clipRule="evenodd"
                                />
                              </svg>
                              Delete
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-x-6 gap-y-4">
                          {/* Floor-level type select, now inside the room loop */}
                          <div className="form-field mb-4">
                            <label
                              htmlFor={`roomTypeSelect-${floorIndex}-${roomIndex}`}
                              className="form-label"
                            >
                              પ્રકાર
                            </label>
                            <select
                              id={`roomTypeSelect-${floorIndex}-${roomIndex}`}
                              name="type"
                              className="form-select w-full p-2 border rounded"
                              value={room.type}
                              onChange={(e) =>
                                handleRoomDetailsChange(
                                  floorIndex,
                                  roomIndex,
                                  e,
                                )
                              }
                              required
                            >
                              <option value="" disabled>
                                Select
                              </option>
                              <option value="પાકા">પાકા</option>
                              <option value="કાચા">કાચા</option>
                              {isFactoryCategory &&
                                floor.floorType === "ગ્રાઉન્ડ ફ્લોર" && (
                                  <option value="પ્લોટ">પ્લોટ</option>
                                )}
                            </select>
                          </div>

                          {/* Inputs for number of rooms */}
                          <div
                            className="form-group flex space-x-0 items-end mt-4"
                            style={{
                              justifyContent: "space-between",
                              marginTop: "5px",
                            }}
                          >
                            {/* સ્લેબ */}
                            <div className="form-field">
                              <label
                                htmlFor={`slabRooms-${floorIndex}-${roomIndex}`}
                                className="form-label text-sm"
                              >
                                સ્લેબ
                              </label>
                              <input
                                type="number"
                                id={`slabRooms-${floorIndex}-${roomIndex}`}
                                name="slabRooms"
                                className="form-input p-2 border rounded w-20"
                                min="0"
                                value={room.slabRooms}
                                onChange={(e) =>
                                  handleRoomDetailsChange(
                                    floorIndex,
                                    roomIndex,
                                    e,
                                  )
                                }
                                maxLength="3"
                                style={{ maxWidth: "45px" }}
                                disabled={
                                  room.type === "કાચા" || room.type === "પ્લોટ"
                                }
                              />
                            </div>

                            {/* પતરા */}
                            <div className="form-field">
                              <label
                                htmlFor={`tinRooms-${floorIndex}-${roomIndex}`}
                                className="form-label text-sm"
                              >
                                પતરા
                              </label>
                              <input
                                type="number"
                                id={`tinRooms-${floorIndex}-${roomIndex}`}
                                name="tinRooms"
                                className="form-input p-2 border rounded w-20"
                                min="0"
                                value={room.tinRooms}
                                onChange={(e) =>
                                  handleRoomDetailsChange(
                                    floorIndex,
                                    roomIndex,
                                    e,
                                  )
                                }
                                maxLength="3"
                                style={{ maxWidth: "45px" }}
                                disabled={room.type === "પ્લોટ"}
                              />
                            </div>

                            {/* પીઢીયા */}
                            <div className="form-field">
                              <label
                                htmlFor={`woodenRooms-${floorIndex}-${roomIndex}`}
                                className="form-label text-sm"
                              >
                                પીઢીયા
                              </label>
                              <input
                                type="number"
                                id={`woodenRooms-${floorIndex}-${roomIndex}`}
                                name="woodenRooms"
                                className="form-input p-2 border rounded w-20"
                                min="0"
                                value={room.woodenRooms}
                                onChange={(e) =>
                                  handleRoomDetailsChange(
                                    floorIndex,
                                    roomIndex,
                                    e,
                                  )
                                }
                                maxLength="3"
                                style={{ maxWidth: "45px" }}
                                disabled={room.type === "પ્લોટ"}
                              />
                            </div>

                            {/* નળીયા */}
                            <div className="form-field">
                              <label
                                htmlFor={`tileRooms-${floorIndex}-${roomIndex}`}
                                className="form-label text-sm"
                              >
                                નળીયા
                              </label>
                              <input
                                type="number"
                                id={`tileRooms-${floorIndex}-${roomIndex}`}
                                name="tileRooms"
                                className="form-input p-2 border rounded w-20"
                                min="0"
                                value={room.tileRooms}
                                onChange={(e) =>
                                  handleRoomDetailsChange(
                                    floorIndex,
                                    roomIndex,
                                    e,
                                  )
                                }
                                maxLength="3"
                                style={{ maxWidth: "45px" }}
                                disabled={room.type === "પ્લોટ"}
                              />
                            </div>
                          </div>

                          {/* Field: રૂમ હોલ દુકાન ગોડાઉન */}
                          <div className="form-field">
                            <label
                              htmlFor={`roomType-${floorIndex}-${roomIndex}`}
                              className="form-label"
                            >
                              {room.type === "પ્લોટ"
                                ? "પ્લોટનો પ્રકાર"
                                : "રૂમ હોલ દુકાન ગોડાઉન"}
                            </label>
                            <select
                              id={`roomType-${floorIndex}-${roomIndex}`}
                              name="roomHallShopGodown"
                              className="form-select w-full p-2 border rounded"
                              value={room.roomHallShopGodown}
                              onChange={(e) =>
                                handleRoomDetailsChange(
                                  floorIndex,
                                  roomIndex,
                                  e,
                                )
                              }
                              required
                            >
                              <option value="" disabled>
                                Select
                              </option>

                              {room.type === "પ્લોટ" ? (
                                FACTORY_PLOT_SUBTYPES.map((subType) => (
                                  <option key={subType} value={subType}>
                                    {subType}
                                  </option>
                                ))
                              ) : (
                                <>
                                  <option value="રૂમ">રૂમ (Room)</option>
                                  <option value="હોલ નાનો">હોલ નાનો</option>
                                  <option
                                    value="હોલ મોટો"
                                    disabled={room.type === "કાચા"}
                                  >
                                    હોલ મોટો
                                  </option>
                                  <option value="દુકાન નાની">દુકાન નાની</option>
                                  <option
                                    value="દુકાન મોટી"
                                    disabled={room.type === "કાચા"}
                                  >
                                    દુકાન મોટી
                                  </option>
                                  <option value="ગોડાઉન નાનું">
                                    ગોડાઉન નાનું
                                  </option>
                                  <option
                                    value="ગોડાઉન મોટું"
                                    disabled={room.type === "કાચા"}
                                  >
                                    ગોડાઉન મોટું
                                  </option>
                                  <option value="ઢાળિયું">ઢાળિયું</option>
                                  <option value="કેબિન">કેબિન</option>
                                  <option value="પાળું">પાળું</option>
                                  <option value="શેડ નાના પતરાવાળા">
                                    શેડ નાના પતરાવાળા
                                  </option>
                                  <option
                                    value="શેડ મોટા પતરાવાળા"
                                    disabled={room.type === "કાચા"}
                                  >
                                    શેડ મોટા પતરાવાળા
                                  </option>
                                  <option value="ફરતી દિવાલ">ફરતી દિવાલ</option>
                                  <option value="મંદીર નાનું">
                                    મંદીર નાનું
                                  </option>
                                  <option value="મઢુલી">મઢુલી</option>
                                  <option value="ઓટો">ઓટો</option>
                                  <option value="છાપરૂ નાનું">
                                    છાપરૂ નાનું
                                  </option>
                                  <option value="other">Other - અન્ય</option>
                                </>
                              )}
                            </select>
                          </div>

                          <div className="form-field">
                            <label
                              htmlFor={`other-${floorIndex}-${roomIndex}`}
                              className="form-label"
                            >
                              અન્ય વિગત
                            </label>

                            <input
                              type="text"
                              id={`description-${floorIndex}-${roomIndex}`}
                              name="description"
                              className="form-input p-2 border rounded w-20"
                              min="0"
                              value={room.description}
                              onChange={(e) =>
                                handleRoomDetailsChange(
                                  floorIndex,
                                  roomIndex,
                                  e,
                                )
                              }
                              style={{ maxWidth: "180px" }}
                              placeholder="રૂમનું નામ"
                            />
                          </div>
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => addRoomDetails(floorIndex)}
                      className="flex items-center px-4 py-2 mt-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
                      style={{ background: "#8f40bc" }}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5 mr-1"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z"
                          clipRule="evenodd"
                        />
                      </svg>
                      વધુ વર્ણન ઉમેરો
                    </button>
                  </div>
                ),
              )}
            </div>

            <button
              type="button"
              onClick={addFloor}
              disabled={allFloorsAdded}
              className="add-floor-button disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z"
                  clipRule="evenodd"
                />
              </svg>
              વધુ માળ ઉમેરો
            </button>

            <br />
          </>
        )}

        <br />
        <br />

        {/* Live Property Description Preview */}
        <div
          style={{
            marginTop: "20px",
            marginBottom: "30px",
            padding: "14px 16px",
            borderRadius: "10px",
            border: "1.5px solid #2563eb",
            background: "#eff6ff",
          }}
        >
          <div
            style={{
              fontSize: "13px",
              fontWeight: "700",
              color: "#1e40af",
              marginBottom: "6px",
            }}
          >
            મિલકતનું વર્ણન (Live Preview):
          </div>
          <div
            style={{
              fontSize: "15px",
              fontWeight: "600",
              color: livePropertyDescription ? "#111827" : "#6b7280",
              lineHeight: "1.5",
            }}
          >
            {livePropertyDescription || "હજુ કોઈ વર્ણન પસંદ થયું નથી..."}
          </div>
        </div>

        <hr />
        <br />
        <br />

        {/* ફળિયું (ખુલ્લી જગ્યા) */}
        <div style={{ display: "flex", gap: "20px" }}>
          {formData?.houseCategory.includes("પ્લોટ") ? (
            <></>
          ) : (
            <>
              <div
                className="form-field"
                style={{ display: "flex", gap: "20px" }}
              >
                <label
                  className="form-label"
                  htmlFor="landArea"
                  style={{ textWrap: "nowrap", userSelect: "none" }}
                >
                  11. ફળિયું (ખુલ્લી જગ્યા)
                </label>

                <input
                  type="checkbox"
                  id="landArea"
                  name="landArea"
                  className="form-input"
                  value={formData.landArea}
                  onChange={handleChange}
                  checked={formData.landArea}
                  style={{ width: "20px" }}
                />
              </div>

              <div>|</div>
            </>
          )}

          {/* બિ.પ. */}
          <div className="form-field" style={{ display: "flex", gap: "20px" }}>
            <label
              className="form-label"
              htmlFor="bp"
              style={{ textWrap: "nowrap", userSelect: "none" }}
            >
              બિ.પ.
            </label>

            <input
              type="checkbox"
              id="bp"
              name="bp"
              className="form-input"
              value={formData.bp}
              onChange={handleChange}
              checked={formData.bp}
              style={{ width: "20px" }}
            />
          </div>
        </div>

        <br />
        <br />

        <div className="form-group">
          {/* Field 16: રસોડું */}
          <div className="form-field">
            <label htmlFor="kitchenCount" className="form-label">
              રસોડું
            </label>
            <input
              type="number"
              id="kitchenCount"
              name="kitchenCount"
              className="form-input"
              min="0"
              value={formData.kitchenCount}
              onChange={handleChange}
              maxLength="3"
            />
          </div>

          {/* Field 17: બાથરૂમ */}
          <div className="form-field">
            <label htmlFor="bathroomCount" className="form-label">
              બાથરૂમ
            </label>
            <input
              type="number"
              id="bathroomCount"
              name="bathroomCount"
              className="form-input"
              min="0"
              value={formData.bathroomCount}
              onChange={handleChange}
              maxLength="3"
            />
          </div>

          {/* Field 18: ફરજો */}
          <div className="form-field">
            <label htmlFor="verandaCount" className="form-label">
              ફરજો
            </label>
            <input
              type="number"
              id="verandaCount"
              name="verandaCount"
              className="form-input"
              min="0"
              value={formData.verandaCount}
              onChange={handleChange}
              maxLength="3"
            />
          </div>

          {/* Field 19: નળ */}
          <div className="form-field">
            <label htmlFor="tapCount" className="form-label">
              નળ
            </label>
            <input
              type="number"
              id="tapCount"
              name="tapCount"
              className="form-input"
              min="0"
              value={formData.tapCount}
              onChange={handleChange}
              maxLength="3"
            />
          </div>

          {/* Field 20: શોચાલ્ય */}
          <div className="form-field">
            <label htmlFor="toiletCount" className="form-label">
              શોચાલ્ય
            </label>
            <input
              type="number"
              id="toiletCount"
              name="toiletCount"
              className="form-input"
              min="0"
              value={formData.toiletCount}
              onChange={handleChange}
              maxLength="3"
            />
          </div>
        </div>

        <br />
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            paddingInline: "20px",
          }}
        >
          <button
            style={{
              background: "yellow",
              padding: "5px 12px",
              borderRadius: "10px",
            }}
            type="button"
            onClick={() => {
              setFormData((prev) => {
                return {
                  ...prev,

                  kitchenCount: 1,
                  bathroomCount: 1,
                  verandaCount: 1,
                  tapCount: 1,
                  toiletCount: 1,
                };
              });
            }}
          >
            બધા - 5
          </button>

          <button
            style={{
              background: "red",
              padding: "5px 12px",
              borderRadius: "10px",
              color: "white",
            }}
            type="button"
            onClick={() => {
              setFormData((prev) => {
                return {
                  ...prev,

                  kitchenCount: "",
                  bathroomCount: "",
                  verandaCount: "",
                  tapCount: "",
                  toiletCount: "",
                };
              });
            }}
          >
            Clear
          </button>

          <button
            style={{
              background: "orange",
              padding: "5px 12px",
              borderRadius: "10px",
            }}
            type="button"
            onClick={() => {
              setFormData((prev) => {
                return {
                  ...prev,

                  tapCount: 1,
                  toiletCount: 1,
                };
              });
            }}
          >
            નળ, શૌ. - 2
          </button>
        </div>

        <br />
        <br />

        {/* Manual House Price Input (Only when isManualHouseTax is true) */}
        {isManualHouseTax && (
          <div
            className="form-field md:col-span-2"
            style={{ marginBottom: "20px" }}
          >
            <label htmlFor="propertyPrice" className="form-label">
              મિલ્કતની કિંમત (House Price) *
            </label>
            <input
              type="number"
              id="propertyPrice"
              name="propertyPrice"
              className="form-input"
              min="0"
              placeholder="દા.ત. 100000"
              value={formData.propertyPrice}
              onChange={handleChange}
              required
            />
          </div>
        )}

        <br />
        <br />

        {/* Field 21: રીમાર્કસ */}
        <div
          className="form-field md:col-span-2"
          style={{ marginBottom: "50px" }}
        >
          <label htmlFor="remarks" className="form-label">
            12. નોંધ/રીમાર્કસ
          </label>

          <input
            type="text"
            id="remarks"
            name="remarks"
            className="form-input"
            list="remarksList"
            placeholder="કોઈ વધારાની નોંધ..."
            value={formData.remarks}
            onChange={handleChange}
          />

          <datalist id="remarksList">
            <option value={formData?.propertyNameOnRecord || ""} />
          </datalist>
        </div>

        {/* Image Upload Section */}
        {Number(imageAkarni || 0) !== 0 ? (
          <>
            <br />
            <br />
            <h2 className="text-2xl font-bold text-gray-800 pt-4 border-t mt-8">
              13. ફોટો
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-1 gap-6">
              <ImageUploadSlot
                label={`મિલ્કત નં. ${formData?.propertyNumber}`}
                label2={`નામ: ${formData?.ownerName}`}
                slotKey="img1"
                formData={formData}
                setFormData={setFormData}
              />

              {Number(imageAkarni || 0) === 2 ? (
                <ImageUploadSlot
                  label="ફોટો 2"
                  slotKey="img2"
                  formData={formData}
                  setFormData={setFormData}
                />
              ) : null}

              {/*
              <ImageUploadSlot
                label="3. માલિકનો ફોટો (Optional)"
                slotKey="img3"
                formData={formData}
                setFormData={setFormData}
              /> */}
            </div>{" "}
            <br />
            <br />
          </>
        ) : null}

        <button
          type="submit"
          className="submit-button"
          disabled={formLoading}
          style={{ position: "fixed", bottom: "80px", maxWidth: "92vw" }}
        >
          {isEditMode ? "અપડેટ" : "સબમિટ"}
        </button>
      </form>
    </div>
  );
};

export default SurvayForm;
