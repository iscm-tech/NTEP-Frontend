import {
  FormEvent,
  // MouseEvent,
  ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import LottieIcon from "../LottieIcon/LottieIcon";
import { Menu, MenuItem } from "@mui/material";
import { useMap } from "react-map-gl";
import $ from "jquery";

// Assets
import account_icon from "../../assets/images/account.json";

// Utils
import { EditModeData, ViewModeContext } from "../../pages/Details/Details";
import { SiteChosenContext } from "../../pages/SiteSelection/SiteSelection";
import { InteractModeContext } from "../../pages/Details/Interact/Interact";
import { SourceID, viewModeArr, viewModeCons } from "../../constants";
import { fitAreaUtls } from "../../utils/fitAreaUtls";

// Components
import TextFieldCustom from "../TextFieldCustom/TextFieldCustom";
import MapboxDraw from "@mapbox/mapbox-gl-draw";
import {
  EditingScenarioBodyType,
  ScenarioType,
} from "@/schemas/scenarios.schema";
import { UserAccountSchema, UserAccountType } from "@/schemas/user.schema";

const EditSideBar = ({
  submitForm,
  children,
  drawTool = null,
}: {
  submitForm: (e: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
  drawTool: MapboxDraw | null;
}) => {
  const { siteChosen } = useContext(SiteChosenContext);
  const { listScenarios, scenarioChosen, setScenarioChosen } =
    useContext(EditModeData);
  const { setViewMode } = useContext(ViewModeContext);
  const { interactMode } = useContext(InteractModeContext);

  const editSideBar = useRef<HTMLDivElement | null>(null);
  const resizerBtn = useRef<HTMLButtonElement | null>(null);

  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const [anchorAccountEl, setAnchorAccountEl] =
    useState<HTMLButtonElement | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [showEditName, setShowEditName] = useState(false);
  const [user, setUser] = useState<UserAccountType | null>(null);

  const { map } = useMap();
  const openMenu = Boolean(anchorEl),
    openAccountMenu = Boolean(anchorAccountEl);

  // function fitArea() {
  //   fitAreaUtls(siteSelectionData.features[site].geometry, map, {
  //     padding: {
  //       top: 20,
  //       bottom: 20,
  //       left: 300,
  //       right: parseInt(window.screenX / 4) + 100,
  //     },
  //     duration: 400,
  //   });
  // }

  useLayoutEffect(() => {
    const auth = localStorage.getItem("authentication");

    if (!auth) return;

    const parse = UserAccountSchema.safeParse(JSON.parse(auth));

    if (!parse.success) {
      localStorage.removeItem("authentication");
      return;
    }

    setUser(parse.data);
  }, []);

  function initResizeableHanlder(
    resizer: HTMLButtonElement,
    siderbar: HTMLDivElement,
  ) {
    var x: number, w: number;
    const controlBox = $(
        ".mapboxgl-control-container .mapboxgl-ctrl-top-right",
      )[0],
      clientX = document.body.clientWidth,
      maxWidthSiderbar = (clientX * 52) / 100,
      minWidthSiderbar = 500;

    function mouseDownHandler(e: MouseEvent) {
      x = e.clientX;
      let sWidth = window.getComputedStyle(siderbar).width;
      w = parseInt(sWidth, 10);

      document.addEventListener("mousemove", mouseMoveHandler);
      document.addEventListener("mouseup", mouseUpHandler);
    }

    function mouseUpHandler() {
      document.removeEventListener("mouseup", mouseUpHandler);
      document.removeEventListener("mousemove", mouseMoveHandler);
    }

    function mouseMoveHandler(e: MouseEvent) {
      let dx = x - e.clientX;
      let cw = w + dx;

      if (cw <= maxWidthSiderbar && cw >= minWidthSiderbar) {
        siderbar.style.width = `${cw}px`;

        controlBox.style.right = `${cw}px`;
      }
    }

    resizer.addEventListener("mousedown", mouseDownHandler);
  }

  function handleCloseMenu() {
    setAnchorEl(null);
  }

  function handleCloseAccountMenu() {
    setAnchorAccountEl(null);
  }

  function handleExitEditMode() {
    // let baseData = JSON.parse(sessionStorage.getItem("geojson_source"));
    // map.getSource(SourceID[interactMode]).setData(baseData[interactMode][site]);
    if (setViewMode) setViewMode(viewModeArr[viewModeCons.interact]);
  }

  // useEffect(() => {
  //   if (typeof scenarioChosen !== "string") {
  //     setShowEditName(false);
  //     // if (scenarioChosen === "Base") loadScenario();
  //     // else loadScenario(scenarioChosen);
  //   } else {
  //     setShowEditName(true);
  //   }
  // }, [scenarioChosen]);

  useEffect(() => {
    if (!map) return;

    if (!(resizerBtn.current && editSideBar.current)) return;

    initResizeableHanlder(resizerBtn.current, editSideBar.current);
    // console.log(map.getMap().hasControl(drawTool));
    if (drawTool && !map.getMap().hasControl(drawTool)) {
      map.getMap().addControl(drawTool, "top-right");

      if (editSideBar.current)
        $(
          ".mapboxgl-control-container .mapboxgl-ctrl-top-right",
        )[0].style.right = `${$(editSideBar.current).width()}px`;
    }

    return () => {
      if (drawTool) map.getMap().removeControl(drawTool);
    };
  }, [siteChosen]);

  return (
    <div
      className="edit-bar__container fixed w-[40%] min-w-[500px] max-w-[52%] right-0 top-0 bottom-0 z-[9999] bg-[#121212] flex flex-row-reverse"
      ref={editSideBar}
    >
      <div className="sidebar__edit overflow-x-hidden overflow-y-auto h-full w-full border-l border-[#5e5e5f]">
        <header className="flex justify-between p-4 border border-l-0 bg-black border-[#2f2f2f] text-white sticky top-0 z-[99999] shadow-md shadow-white/20">
          <div className="flex gap-3 w-[50%]">
            <p className="capitalize font-bold 2xl:text-2xl text-xl whitespace-nowrap">
              {siteChosen && siteChosen.properties.site_name}
            </p>
            <button
              className="w-full text-sm hover:bg-white/20 rounded-md px-2 flex items-center gap-3"
              onClick={(e: React.MouseEvent<HTMLButtonElement>) =>
                setAnchorEl(e.currentTarget)
              }
            >
              <span className="w-[80%] truncate">
                {scenarioChosen && scenarioChosen.name}
              </span>
              <span>
                <i className="fa-regular fa-square-caret-down"></i>
              </span>
            </button>
            <Menu
              style={{ zIndex: 999999 }}
              id="scenarios-menu"
              open={openMenu}
              onClose={handleCloseMenu}
              anchorEl={anchorEl}
              className="w-[300px]"
            >
              {listScenarios &&
                listScenarios.map((scenario) => (
                  <MenuItem
                    key={scenario.name}
                    className="truncate w-full flex gap-3"
                    title={
                      scenario.name +
                      " " +
                      new Date(scenario.created_date).toUTCString()
                    }
                    onClick={() => {
                      if (setScenarioChosen) {
                        setScenarioChosen(scenario);
                        handleCloseMenu();
                      }
                    }}
                  >
                    <span className="text-sm">{scenario.name}</span>
                    <span className="text-xs text-gray-600 w-full truncate">
                      {new Date(scenario.created_date).toLocaleDateString() +
                        " " +
                        new Date(scenario.created_date).toLocaleTimeString()}
                    </span>
                  </MenuItem>
                ))}
              <MenuItem
                style={{ borderTop: "1px solid #5e5e5f" }}
                onClick={() => {
                  if (setScenarioChosen && siteChosen) {
                    setScenarioChosen({
                      id: -1,
                      name: "Untitled",
                      created_date: new Date(),
                      id_site: siteChosen.properties.id,
                      id_user: user ? Number(user.account.id) : 0,
                      author: user ? user.account.displayName : "",
                    });
                    handleCloseMenu();
                  }
                }}
              >
                <i className="fa-solid fa-plus mr-2"></i>
                New
              </MenuItem>
            </Menu>
          </div>
          <div className="flex items-center justify-end gap-1 w-full">
            <p className="text-sm flex items-center justify-end w-[48%] hover:bg-black/60">
              Hello
              <span className="inline-block mx-1 truncate">
                {user && user.account.displayName}
              </span>
              !
            </p>
            <button
              onClick={(e: React.MouseEvent<HTMLButtonElement>) =>
                setAnchorAccountEl(e.currentTarget)
              }
            >
              <LottieIcon
                iconType={account_icon}
                size={30}
                isAnimateOnHover={true}
                style={{ cursor: "pointer" }}
              />
            </button>
            <Menu
              style={{ zIndex: 999999 }}
              id="account-menu"
              open={openAccountMenu}
              onClose={handleCloseAccountMenu}
              anchorEl={anchorAccountEl}
            >
              <MenuItem
                onClick={() => {
                  // handleExitEditMode();
                  handleCloseAccountMenu();
                }}
              >
                <p className="text-sm font-bold">Close Edit Mode</p>
              </MenuItem>
              <MenuItem
                onClick={() => {
                  // firebaseAuth.signOut().then(() => {
                  //   window.location.reload();
                  // });
                }}
              >
                <p className="text-sm text-red-500 font-bold">Log out</p>
              </MenuItem>
            </Menu>
          </div>
        </header>
        {scenarioChosen?.name.toLowerCase() !== "base" ? (
          <section className="px-3 py-4 w-full">
            <form onSubmit={submitForm}>
              {showEditName && (
                <div className="flex items-center gap-4 pr-3">
                  <span className="text-xl text-white">Scenario:</span>
                  <TextFieldCustom
                    fieldName="scenario-name"
                    label="Name"
                    variant="outlined"
                    type="text"
                    isRequired={true}
                    showHelper={true}
                    value={scenarioChosen}
                    triggers={(e: any) => {
                      if (setScenarioChosen) setScenarioChosen(e.target.value);
                    }}
                    helperText={
                      "You can't rename the scenario after it has been uploaded!"
                    }
                  />
                </div>
              )}
              {children}
            </form>
          </section>
        ) : (
          <p className="text-center text-lg italic mt-4 text-[#ccc]">
            You can&apos;t edit &quot;Base&quot; version. <br /> If you want to
            edit your own scenario, please create a new one.
          </p>
        )}
      </div>
      <button
        className="resize__button bg-black/20 cursor-w-resize px-[6px]"
        ref={resizerBtn}
      >
        <i className="ti-split-h text-white text-base"></i>
      </button>
      {isLoading && <loading />}
      <button
        className="absolute -left-9 bottom-5 hover:scale-[1.28] cursor-pointer transition-transform"
        // onClick={fitArea}
      >
        <i
          className="ti-target text-2xl text-white"
          title="Back to the current site"
        ></i>
      </button>
    </div>
  );
};

export default EditSideBar;
