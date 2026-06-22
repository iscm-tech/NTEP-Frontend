import {
  createContext,
  Dispatch,
  SetStateAction,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useMap } from "react-map-gl";
import $ from "jquery";
import { useQuery } from "@tanstack/react-query";

// State Management
import { SiteChosenContext } from "../SiteSelection/SiteSelection";

// Utils
import { fitAreaUtls } from "../../utils/fitAreaUtls";
import {
  viewModeArr,
  viewModeCons,
  viewModeIndexDefault,
  viewModeType,
} from "../../constants";

// Services
import scenarioServices from "@/services/data/scenario.services";
import siteServices from "@/services/data/site.services";

// Assets
import "./Details.css";

// Components
import Interact from "./Interact/Interact";
import Project from "./Project/Project";
import { AxiosError } from "axios";
import { toast } from "@/hooks/use-toast";
import { ScenarioType } from "@/schemas/scenarios.schema";
// import Overview from "./Overview/Overview";

export const ViewModeContext = createContext<{
  viewMode: viewModeType;
  setViewMode: Dispatch<SetStateAction<viewModeType>> | null;
}>({ viewMode: viewModeArr[viewModeCons.interact], setViewMode: null });

export const EditModeData = createContext<{
  listScenarios: ScenarioType[] | null;
  scenarioChosen: ScenarioType | null;
  setScenarioChosen: Dispatch<SetStateAction<ScenarioType | null>> | null;
}>({ listScenarios: null, scenarioChosen: null, setScenarioChosen: null });

const Details = () => {
  const params = useParams();
  const { siteChosen, setSiteChosen } = useContext(SiteChosenContext);

  // get site selected index from params in url
  const { site: siteParam, project } = useParams();
  const navbarRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);

  const { map } = useMap();
  const navigator = useNavigate();

  // ------------------------- States
  const [isLoading, setIsLoading] = useState(false);
  const [scenarioChosen, setScenarioChosen] = useState<ScenarioType | null>(
    null,
  );
  const [listScenarios, setListScenarios] = useState<ScenarioType[] | null>(
    null,
  );
  const [lastViewMode, setLastViewMode] = useState(
    viewModeArr[viewModeIndexDefault],
  );
  // Set default mode is "interact"
  const [viewMode, setViewMode] = useState(viewModeArr[viewModeIndexDefault]);
  const [areaName, setAreaName] = useState("");

  // REACT QUERIES
  const { data: siteChosenQuery } = useQuery({
    queryKey: ["site detail", siteChosen?.properties.id ?? Number(siteParam)],
    queryFn: async () => {
      try {
        if (
          siteChosen ||
          (!isNaN(Number(siteParam)) && !isNaN(Number(project)))
        ) {
          const {
            data: { site, bbox },
            message,
          } = (
            await siteServices.getSiteInformation(
              Number(project),
              siteChosen?.properties.id ?? Number(siteParam),
            )
          ).data;

          toast({
            title: message,
            duration: 2500,
          });

          setSiteChosen(site);

          return { site, bbox };
        }

        toast({
          title: "Error",
          duration: 2500,
          variant: "destructive",
        });

        return null;
      } catch (error) {
        const e = error as AxiosError<{ message: string }>;

        toast({
          title: e.response?.data.message ?? "Error",
          duration: 2500,
          variant: "destructive",
        });

        return null;
      }
    },
  });

  const fitArea = () => {
    if (siteChosenQuery?.bbox && map) {
      if (viewMode !== viewModeArr[viewModeCons.overview])
        fitAreaUtls(siteChosenQuery.bbox, map, {
          padding: { top: 60, bottom: 60, left: 60, right: 60 },
          duration: 400,
        });
      else
        fitAreaUtls(siteChosenQuery.bbox, map, {
          padding: { top: 60, bottom: 60, left: 600, right: 50 },
          duration: 400,
        });
    }
  };

  async function loadingScenarios() {
    setIsLoading(true);

    try {
      if (siteChosenQuery) {
        let listScenarios: ScenarioType[] = [];

        // If in editor mode, show only scenarios belong to that user
        if (viewMode === viewModeArr[viewModeCons.edit]) {
          listScenarios = (
            await scenarioServices.getUserScenarioList(
              siteChosenQuery.site.properties.id,
              1,
            )
          ).data.data;
        } else {
          listScenarios = (
            await scenarioServices.getSiteScenariosList(
              siteChosenQuery.site.properties.id,
            )
          ).data.data;
        }

        if (!listScenarios.length)
          throw new Error("This site doesn't have any scenario");

        setListScenarios(listScenarios);
        setScenarioChosen(listScenarios[0]);

        fitArea();
        setAreaName(siteChosenQuery.site.properties.site_name);
      }
    } catch (error) {
      console.log(error, "Error at Loading Scenarios");
    }
    setIsLoading(false);
  }

  useEffect(() => {
    // Loading scenarios and initial it
    loadingScenarios();
  }, [viewMode, siteChosen]);

  // navbar handler
  const handleShowNavbar = useCallback(
    (e: MouseEvent) => {
      if (!navbarRef.current || !e.target) return;

      // When client'mouse axis y value is less than 40 or hover on navbar, show navbar
      if (e.clientY <= 40) {
        navbarRef.current.classList.add("details__navbar--show");
      } else if (
        !(
          $(e.target).parents(".details__navbar").length ||
          $(e.target).hasClass("details__navbar")
        )
      ) {
        navbarRef.current.classList.remove("details__navbar--show");
      }
    },
    [navbarRef.current],
  );

  // handle Top Navbar
  useEffect(() => {
    // Wait 2s to hide the navabar and set navbar event handler function
    if (!navbarRef.current) return;

    timer.current = setTimeout(() => {
      if (!navbarRef.current) return;

      navbarRef.current.classList.remove("details__navbar--show");
      document.addEventListener("mousemove", handleShowNavbar);
    }, 2000);

    return () => {
      // release memory
      timer.current && clearTimeout(timer.current);
      document.removeEventListener("mousemove", handleShowNavbar);
    };
  }, [navbarRef.current]);

  useEffect(() => {
    if (viewMode === viewModeArr[viewModeCons.edit]) {
      timer.current && clearTimeout(timer.current);
      document.removeEventListener("mousemove", handleShowNavbar);
    } else {
      document.addEventListener("mousemove", handleShowNavbar);
    }
  }, [viewMode]);

  return (
    <EditModeData.Provider
      value={{ listScenarios, scenarioChosen, setScenarioChosen }}
    >
      {viewMode !== viewModeArr[viewModeCons.edit] && (
        <div
          className="details__navbar details__navbar--show opacity-100"
          ref={navbarRef}
        >
          <div className="flex items-center justify-center gap-1">
            <h3
              className="capitalize cursor-pointer relative pr-5
            after:w-[1.25px] after:h-[200%] after:bg-[#ddd] after:absolute after:top-1/2 after:-translate-y-1/2 after:left-full after:rounded-xl"
              onClick={() => navigator("/")}
              title="Home"
            >
              Night Time Economy
            </h3>
            <button
              className="cursor-pointer capitalize ml-4 px-3 hover:text-white transition-colors duration-150"
              onClick={fitArea}
            >
              {areaName}
            </button>
            <button
              className={`text-white text-center ${
                viewMode === viewModeArr[viewModeCons.overview] &&
                "current-mode"
              }`}
              onClick={() => {
                setLastViewMode(viewMode);
                setViewMode(viewModeArr[viewModeCons.overview]);
              }}
            >
              Overview
            </button>
            <button
              className={`text-white text-center ${
                viewMode === viewModeArr[viewModeCons.interact] &&
                "current-mode"
              }`}
              onClick={() => {
                setLastViewMode(viewMode);
                setViewMode(viewModeArr[viewModeCons.interact]);
              }}
            >
              Interact
            </button>
            <button
              className={`text-white text-center ${
                viewMode === viewModeArr[viewModeCons.project] && "current-mode"
              }`}
              onClick={() => {
                setLastViewMode(viewMode);
                setViewMode(viewModeArr[viewModeCons.project]);
              }}
            >
              Project
            </button>
          </div>
        </div>
      )}

      {(viewMode === viewModeArr[viewModeCons.interact] ||
        viewMode === viewModeArr[viewModeCons.edit]) &&
        siteChosen && (
          <ViewModeContext.Provider value={{ viewMode, setViewMode }}>
            <Interact />
          </ViewModeContext.Provider>
        )}
      {/* {viewMode === viewModeArr[viewModeCons.project] && siteChosen && (
        <Project
          siteIndex={siteChosen.properties.id}
          projectName={siteChosen.properties.site_name}
          setShowProjectMode={() => setViewMode(lastViewMode)}
        />
      )} */}
      {/* {viewMode === viewModeArr[viewModeCons.overview] && siteChosen && (
        <Overview areaName={areaName} siteIndex={siteChosen} />
      )} */}
      {isLoading && <loading />}
    </EditModeData.Provider>
  );
};

export default Details;
