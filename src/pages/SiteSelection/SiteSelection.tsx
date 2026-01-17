import { createContext, useEffect, useState } from "react";
import { Layer, MapRef, Source, useMap } from "react-map-gl";
import { Outlet, useNavigate, useParams } from "react-router-dom";
import $ from "jquery";
import mapboxgl from "mapbox-gl";
import "./SiteSelection.css";
import loadcat from "../../assets/images/loadcat.gif";
import { SiteCollectionType, SiteType } from "@/schemas/site.schema";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import SiteServices from "../../services/data/site.services";

const SitePolygon = ({
  feature,
  index,
  map,
  setSiteChosen,
}: {
  feature: SiteType;
  index: number;
  map: MapRef;
  setSiteChosen: React.Dispatch<React.SetStateAction<SiteType | null>>;
}) => {
  const navigate = useNavigate();

  let name = `${feature.properties.id}`;

  // Set event listeners to each layer
  useEffect(() => {
    function handleChooseSite() {
      setSiteChosen(feature);
      navigate(`./${feature.properties.id}`);
    }

    function handleHoverChangeCursor() {
      map.getMap().doubleClickZoom.disable();
      map.getCanvas().style.cursor = "pointer";
    }

    function handleDragChangeCursor() {
      map.getCanvas().style.cursor = "grab";
    }

    function reset() {
      map.getMap().doubleClickZoom.enable();
      map.getCanvas().style.cursor = "grab";
    }

    map.on("click", `fill_${name}`, handleChooseSite);
    map.on("mouseenter", `fill_${name}`, handleHoverChangeCursor);
    map.on("mouseleave", `fill_${name}`, reset);
    map.on("dragstart", `fill_${name}`, handleDragChangeCursor);
    map.on("dragend", `fill_${name}`, handleHoverChangeCursor);

    return () => {
      map.off("click", `fill_${name}`, handleChooseSite);
      map.off("mouseenter", `fill_${name}`, handleHoverChangeCursor);
      map.off("mouseleave", `fill_${name}`, reset);
      map.off("dragstart", `fill_${name}`, handleDragChangeCursor);
      map.off("dragend", `fill_${name}`, handleHoverChangeCursor);
    };
  }, []);

  return (
    <Source key={name} id={name} type="geojson" data={feature}>
      <Layer
        type="line"
        paint={{
          "line-color": "#fff",
          "line-width": 0.4,
        }}
      />
      <Layer
        id={`fill_${name}`}
        type="fill"
        paint={{ "fill-color": "rgba(13, 16, 92, 0.3)" }}
      />
    </Source>
  );
};

export const SiteChosenContext = createContext<{
  siteChosen: SiteType | null;
  setSiteChosen: React.Dispatch<React.SetStateAction<SiteType | null>> | null;
}>({
  siteChosen: null,
  setSiteChosen: null,
});
export const SiteDataContext = createContext<{
  siteSelectionData: SiteCollectionType | null;
}>({
  siteSelectionData: null,
});

const SiteSelection = () => {
  const params = useParams();
  const queryClient = useQueryClient();
  const { map } = useMap();

  // this is represents the selected area index
  const [siteChosen, setSiteChosen] = useState<SiteType | null>(null);
  const [projectData, setProjectData] = useState(
    sessionStorage.getItem("geojson_source")
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!loading && projectData && Object.keys(projectData).length > 0)
      handleLoadSite();
  }, [params.area, projectData]);

  const siteCollection = useQuery({
    queryKey: ["site collection"],
    queryFn: async () => {
      const {
        data: { sites, bbox },
        message,
      } = await SiteServices.getSiteCollection(1);

      return { sites, bbox };
    },
  });

  useEffect(() => {
    $(".orient-marker").fadeOut();

    if (loading) {
      let source = {};
    }
  }, []);

  // Handling to display all areas in a viewport
  const handleLoadSite = () => {
    if (siteCollection.data) {
      var bounds = new mapboxgl.LngLatBounds(siteCollection.data.bbox);

      if (map)
        map.fitBounds(bounds, {
          padding: { top: 20, bottom: 20, left: 20, right: 20 },
          duration: 3000,
        });
    }
  };

  // let counter = 0;

  return (
    <>
      {map && !loading && siteCollection.data?.sites && (
        <>
          {siteCollection.data?.sites.features.map((feature, index) => (
            <SitePolygon
              key={feature.properties.id}
              feature={feature}
              index={index}
              map={map}
              setSiteChosen={setSiteChosen}
            />
          ))}

          <SiteDataContext.Provider
            value={{
              siteSelectionData: siteCollection.data.sites,
            }}
          >
            <SiteChosenContext.Provider value={{ siteChosen, setSiteChosen }}>
              {/* Children Component will be mounted here, and childrent component has siteChosenIndex as a prop */}
              <Outlet />
            </SiteChosenContext.Provider>
          </SiteDataContext.Provider>
        </>
      )}

      {loading && (
        <div className="fixed top-0 bottom-0 right-0 left-0 bg-black/85 z-[99999] flex items-end pl-5 pb-2">
          <span className="max-w-[250px] flex gap-2 flex-col">
            <span className="flex items-end gap-3">
              <img src={loadcat} alt="" width="60" />
              <p className="loading-wrap text-white font-[Raleway] tracking-[8px]">
                <span style={{ "--i": 1 } as React.CSSProperties}>L</span>
                <span style={{ "--i": 2 } as React.CSSProperties}>o</span>
                <span style={{ "--i": 3 } as React.CSSProperties}>a</span>
                <span style={{ "--i": 4 } as React.CSSProperties}>d</span>
                <span style={{ "--i": 5 } as React.CSSProperties}>i</span>
                <span style={{ "--i": 6 } as React.CSSProperties}>n</span>
                <span style={{ "--i": 7 } as React.CSSProperties}>g</span>
                <span style={{ "--i": 8 } as React.CSSProperties}>.</span>
                <span style={{ "--i": 9 } as React.CSSProperties}>.</span>
                <span style={{ "--i": 10 } as React.CSSProperties}>.</span>
              </p>
            </span>
            <div className="barload-container w-[250px]"></div>
          </span>
        </div>
      )}
    </>
  );
};

export default SiteSelection;
