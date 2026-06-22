import { createContext, useEffect, useState } from "react";
import { Layer, MapRef, Source, useMap } from "react-map-gl";
import { Outlet, useNavigate, useParams } from "react-router-dom";
import $ from "jquery";
import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";
import mapboxgl from "mapbox-gl";
import { toast } from "@/hooks/use-toast";

import "./SiteSelection.css";
import loadcat from "../../assets/images/loadcat.gif";

import { SiteType } from "@/schemas/site.schema";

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

// Context
export const SiteChosenContext = createContext<{
  siteChosen: SiteType | null;
  setSiteChosen: React.Dispatch<React.SetStateAction<SiteType | null>>;
}>({
  siteChosen: null,
  setSiteChosen: () => {},
});

const SiteSelection = () => {
  const { map } = useMap();
  const { project } = useParams();

  // this is represents the selected area index
  const [siteChosen, setSiteChosen] = useState<SiteType | null>(null);
  const [loading, setLoading] = useState(false);

  const { data: siteCollection } = useQuery({
    queryKey: ["site collection"],
    queryFn: async () => {
      setLoading(true);
      try {
        if (Number.isNaN(project)) throw new Error("Invalid select project");

        const {
          data: { sites, bbox },
          message,
        } = (await SiteServices.getSiteCollection(Number(project))).data;

        setLoading(false);

        toast({
          title: message,
          duration: 2500,
        });

        return { sites, bbox };
      } catch (error) {
        const e = error as AxiosError<{ message: string }>;

        toast({
          title: e.response?.data.message ?? "Error",
          duration: 2500,
          variant: "destructive",
        });
      }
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
    if (siteCollection) {
      var bounds = new mapboxgl.LngLatBounds(siteCollection.bbox);

      if (map)
        map.fitBounds(bounds, {
          padding: { top: 20, bottom: 20 },
          duration: 3000,
        });
    }
  };

  useEffect(() => {
    if (!loading) handleLoadSite();
  }, [siteCollection]);

  return (
    <>
      {map && !loading && siteCollection?.sites && (
        <>
          {siteCollection?.sites.features.map((feature, index) => (
            <SitePolygon
              key={feature.properties.id}
              feature={feature}
              index={index}
              map={map}
              setSiteChosen={setSiteChosen}
            />
          ))}

          <SiteChosenContext.Provider value={{ siteChosen, setSiteChosen }}>
            {/* Children Component will be mounted here, and childrent component has siteChosenIndex as a prop */}
            <Outlet />
          </SiteChosenContext.Provider>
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
