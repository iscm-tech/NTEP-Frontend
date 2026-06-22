import {
  useEffect,
  useState,
  useContext,
  createContext,
  useLayoutEffect,
} from "react";
import { useNavigate } from "react-router-dom";
import { useMap } from "react-map-gl";
// Utils
import "@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css";
import "./Interact.css";

// Assets
import categories from "../../../assets/images/categories.json";
import {
  interactMode,
  viewModeCons,
  SourceID,
  interactModeType,
  viewModeArr,
} from "../../../constants";
import { SiteChosenContext } from "../../SiteSelection/SiteSelection";
import { EditModeData, ViewModeContext } from "../Details";

// Components"
import SpeedDialCustom from "../../../components/SpeedDialCustom/SpeedDialCustom";
import LottieIcon from "../../../components/LottieIcon/LottieIcon";
import Landuse from "./Landuse/Landuse";
import Buildinguse from "./Buildinguse/Buildinguse";
import Activities from "./Activities/Activities";
import Interview from "./Interview/Interview";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fitAreaUtls } from "@/utils/fitAreaUtls";
import { ScenarioSchema } from "@/schemas/scenarios.schema";
import { UserAccountSchema, UserAccountType } from "@/schemas/user.schema";
import { useToast } from "@/hooks/use-toast";

export const InteractModeContext = createContext<{
  interactMode: interactModeType;
}>({ interactMode: interactMode.landuse });

const Interact = () => {
  const { listScenarios, scenarioChosen, setScenarioChosen } =
    useContext(EditModeData);
  const { siteChosen, setSiteChosen } = useContext(SiteChosenContext);
  const { viewMode, setViewMode } = useContext(ViewModeContext);

  const navigator = useNavigate();

  const { map } = useMap();
  const { toast } = useToast();

  const [user, setUser] = useState<UserAccountType | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [filterMode, setFilterMode] = useState<interactModeType>(
    interactMode.buildinguse,
  );

  // Handle Fitbounds to the selected area
  // const fitArea = () => {
  //   if (viewMode === viewModeCons.edit) {
  //     fitAreaUtls(siteChosen.geometry, map, {
  //       padding: {
  //         top: 20,
  //         bottom: 20,
  //         left: 300,
  //         right: parseInt(window.screenX / 4) + 100,
  //       },
  //       duration: 400,
  //     });
  //   } else if (filterMode !== interactMode.interview)
  //     fitAreaUtls(siteSelectionData.features[siteIndex]?.geometry, map, {
  //       padding: { top: 60, bottom: 60, left: 60, right: 60 },
  //       duration: 400,
  //     });
  //   else
  //     fitAreaUtls(siteSelectionData.features[siteIndex].geometry, map, {
  //       padding: { top: 60, bottom: 60, left: 600, right: 50 },
  //       duration: 400,
  //     });
  // };

  // useEffect(() => {
  //   if (!map.hasControl(draw)) {
  //     console.log("draw control");
  //     // Add the Draw control to your map
  //     map.addControl(draw);
  //   }
  // }, [viewMode]);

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

  useEffect(() => {
    if (setScenarioChosen && listScenarios) setScenarioChosen(listScenarios[0]);
  }, [siteChosen, listScenarios]);

  return (
    <>
      <div className="sidebar">
        <div className="details__filter">
          <div
            className={`details__filter-tool ${
              filterMode === interactMode.landuse &&
              "details__filter-tool--active"
            }`}
            onClick={() => setFilterMode(interactMode.landuse)}
          >
            <p className="text-xl">Land Use</p>
          </div>
          <div
            className={`details__filter-tool ${
              filterMode === interactMode.buildinguse &&
              "details__filter-tool--active"
            }`}
            onClick={() => setFilterMode(interactMode.buildinguse)}
          >
            <p className="text-xl">Building Use</p>
          </div>
          <div
            className={`details__filter-tool ${
              filterMode === interactMode.activities &&
              "details__filter-tool--active"
            }`}
            onClick={() => setFilterMode(interactMode.activities)}
          >
            <p className="text-xl">Activities Point</p>
          </div>
          <div
            className={`details__filter-tool ${
              filterMode === interactMode.interview &&
              "details__filter-tool--active"
            }`}
            onClick={() => setFilterMode(interactMode.interview)}
          >
            <p className="text-xl">Interview Point</p>
          </div>
        </div>

        {!(viewMode === viewModeArr[viewModeCons.edit]) && listScenarios && (
          <div className="mt-4 ml-2">
            <Select
              value={String(scenarioChosen?.id)}
              onValueChange={(val) => {
                listScenarios.forEach((scenario) => {
                  if (scenario.id === Number(val) && setScenarioChosen)
                    setScenarioChosen(scenario);
                });
              }}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue
                  placeholder="Select a scenario"
                  className="bg-black"
                />
              </SelectTrigger>
              <SelectContent className="max-h-[250px]">
                <SelectGroup>
                  {listScenarios &&
                    listScenarios.map((scenario) => (
                      <SelectItem
                        key={scenario.id + "-" + scenario.id_site}
                        className="cursor-pointer"
                        value={String(scenario.id)}
                      >
                        {scenario.name}
                      </SelectItem>
                    ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <InteractModeContext.Provider value={{ interactMode: filterMode }}>
        {filterMode === interactMode.landuse && siteChosen && <Landuse />}

        {filterMode === interactMode.buildinguse && siteChosen && (
          <Buildinguse />
        )}

        {filterMode === interactMode.activities && siteChosen && <Activities />}

        {filterMode === interactMode.interview && siteChosen && <Interview />}
      </InteractModeContext.Provider>

      {viewMode !== viewModeArr[viewModeCons.edit] && (
        <div className="fixed top-6 right-6 flex flex-row-reverse">
          <SpeedDialCustom
            direction="down"
            icon={
              <LottieIcon
                iconType={categories}
                size={30}
                color="black"
                isAnimateOnHover={true}
                style={{}}
              />
            }
            actions={
              user
                ? [
                    {
                      name: user.account.displayName,
                      icon: <i className="fa-solid fa-user"></i>,
                      action: () => {},
                    },
                    {
                      name: "Edit Mode",
                      icon: <i className="fa-solid fa-pen-ruler"></i>,
                      action: () => {
                        if (setViewMode)
                          setViewMode(viewModeArr[viewModeCons.edit]);
                      },
                    },
                    // {
                    //   name: "Log out",
                    //   icon: (
                    //     <i className="text-white fa-solid fa-person-walking-dashed-line-arrow-right"></i>
                    //   ),
                    //   action: () => {
                    //     // firebaseAuth.signOut().then(() => {
                    //     //   window.location.reload();
                    //     // });
                    //   },
                    //   bg: "#ce2027",
                    // },
                  ]
                : [
                    {
                      name: "Log in",
                      icon: <i className="fa-solid fa-user"></i>,
                      action: () => {
                        navigator("/auth");
                      },
                    },
                  ]
            }
          />
        </div>
      )}

      {isLoading && <loading />}
    </>
  );
};

export default Interact;
