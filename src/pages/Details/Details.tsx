import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useMap } from "react-map-gl";
import $ from "jquery";

// Utils
import { fitAreaUtls } from "../../utils/fitAreaUtls";
import {
  SiteChosenContext,
  SiteDataContext,
} from "../SiteSelection/SiteSelection";
import {
  viewModeArr,
  viewModeCons,
  viewModeIndexDefault,
} from "../../constants";
import firebaseAuth from "../../services/firebase/firebaseAuth";

// Assets
import "./Details.css";

// Components
import Interact from "./Interact/Interact";
import Project from "./Project/Project";
import Overview from "./Overview/Overview";
import { SiteType } from "@/schemas/site.schema";
import { useQuery } from "@tanstack/react-query";
import siteServices from "@/services/data/site.services";
import scenarioServices from "@/services/data/scenario.services";
import { ScenarioType } from "@/schemas/scenarios.schema";

export const ViewModeContext = createContext({});
export const EditModeData = createContext(null);

const Details = () => {
  const params = useParams();
  const { siteChosen, setSiteChosen } = useContext(SiteChosenContext);
  const { siteSelectionData } = useContext(SiteDataContext);

  // get site selected index from params in url
  const { siteParam } = useParams();
  const navbarRef = useRef<HTMLDivElement>(null);
  const timer = useRef();

  const { map } = useMap();

  const navigator = useNavigate();

  const [isLoading, setIsLoading] = useState(false);
  const [scenarioChosen, setScenarioChosen] = useState("Base");
  const [listScenarios, setListScenarios] = useState(null);
  const [lastViewMode, setLastViewMode] = useState(
    viewModeArr[viewModeIndexDefault]
  );
  // Set default mode is "interact"
  const [viewMode, setViewMode] = useState(viewModeArr[viewModeIndexDefault]);
  const [areaName, setAreaName] = useState("");

  const siteChosenQuery = useQuery({
    queryKey: ["site detail"],
    queryFn: async () => {
      if (siteChosen || !isNaN(Number(siteParam))) {
        const {
          data: { site, bbox },
          message,
        } = await siteServices.getSiteInformation(
          0,
          siteChosen?.properties.id ?? Number(siteParam)
        );

        return { site, bbox };
      }
    },
  });

  const fitArea = () => {
    if (siteChosenQuery.data?.bbox && map) {
      if (viewMode !== viewModeArr[viewModeCons.overview])
        fitAreaUtls(siteChosenQuery.data.bbox, map, {
          padding: { top: 60, bottom: 60, left: 60, right: 60 },
          duration: 400,
        });
      else
        fitAreaUtls(siteChosenQuery.data.bbox, map, {
          padding: { top: 60, bottom: 60, left: 600, right: 50 },
          duration: 400,
        });
    }
  };

  // navbar hanlder
  const handleShowNavbar = useCallback((e: MouseEvent) => {
    // When client'mouse axis y value is less than 40 or hover on navbar, show navbar
    if (navbarRef.current && e.clientY <= 40) {
      if (
        $(e.target as HTMLDivElement).parents(".details__navbar").length ||
        $(e.target as HTMLDivElement).hasClass("details__navbar")
      )
        navbarRef.current.classList.add("details__navbar--show");
      else {
        navbarRef.current.classList.remove("details__navbar--show");
      }
    }
  }, []);

  async function loadingScenarios() {
    setIsLoading(true);

    try {
      if (siteChosenQuery.data) {
        let listScenarios: ScenarioType[] = [],
          updated = [];

        // If in editor mode, show only scenarios belong to that user
        if (viewMode === viewModeCons.edit) {
          res.prefixes.forEach((folderRef) => {
            if (
              folderRef.name.startsWith(firebaseAuth.auth.currentUser.email)
            ) {
              listScenarios.push(folderRef);
            }
          });

          const res = await scenarioServices.getUserScenarioList(siteChosenQuery.data.site.properties.id, )
          
        } else {
          let res = await scenarioServices.getSiteScenariosList(
            siteChosenQuery.data?.site.properties.id
          );
        }

        if (listScenarios.length > 0) {
          for (let scenario of listScenarios) {
            let res = await listChild(scenario.fullPath);
            let meta = await getMeta(res.items[0]);
            updated.push({ date: meta.updated, parent: meta.ref.parent });
          }
          updated.sort((a, b) =>
            new Date(a.date) > new Date(b.date) ? -1 : 1
          );
          setListScenarios(updated);
          if (viewMode === viewModeCons.edit)
            setScenarioChosen(updated[0].parent);
        } else {
          setListScenarios(null);
          if (viewMode === viewModeCons.edit) setScenarioChosen("Base");
        }
      }
    } catch (error) {
      console.log(error, "Error at Loading Scenarios");
    }

    setIsLoading(false);
  }

  useEffect(() => {
    // Loading scenarios and initial it
    loadingScenarios();
  }, [viewMode, siteIndex]);

  // Change Selected Site State
  useEffect(() => {
    let idChosen = findSiteIndex(site);
    setSiteIndex(`${idChosen}`);
    if (!siteChosen) {
      setSiteChosen(siteSelectionData.features[idChosen]);
    }
  }, [site]);

  useEffect(() => {
    if (siteChosen) setAreaName(siteChosen.properties.id);
  }, [siteChosen]);

  // handle Top Navbar
  useEffect(() => {
    // Wait 2s to hide the navabar and set navbar event handler function
    timer.current = setTimeout(() => {
      navbarRef.current.classList.remove("details__navbar--show");
      document.addEventListener("mousemove", handleShowNavbar);
    }, 2000);

    return () => {
      // release memory
      clearTimeout(timer.current);
      document.removeEventListener("mousemove", handleShowNavbar);
    };
  }, []);

  useEffect(() => {
    if (viewMode === viewModeCons.edit) {
      clearTimeout(timer);
      document.removeEventListener("mousemove", handleShowNavbar);
    } else {
      document.addEventListener("mousemove", handleShowNavbar);
    }
  }, [viewMode]);

  return (
    <EditModeData.Provider
      value={{ listScenarios, scenarioChosen, setScenarioChosen }}
    >
      {viewMode !== viewModeCons.edit && (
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
        viewMode === viewModeCons.edit) &&
        siteIndex && (
          <ViewModeContext.Provider value={{ viewMode, setViewMode }}>
            <Interact siteIndex={siteIndex} />
          </ViewModeContext.Provider>
        )}
      {viewMode === viewModeArr[viewModeCons.project] && siteIndex && (
        <Project
          siteIndex={siteIndex}
          projectName={site}
          setShowProjectMode={() => setViewMode(lastViewMode)}
        />
      )}
      {viewMode === viewModeArr[viewModeCons.overview] && siteIndex && (
        <Overview areaName={areaName} siteIndex={siteIndex} />
      )}
      {isLoading && <loading />}
    </EditModeData.Provider>
  );
};

export default Details;
