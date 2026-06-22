import { useContext, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { initialViewState } from "../../contexts/initialViewContext";
import { useMap } from "react-map-gl";
import * as turf from "@turf/turf";
import mapboxgl from "mapbox-gl";
import $ from "jquery";

import "./HomePage.css";
import logo from "../../assets/images/logo.svg";
import { useQuery } from "@tanstack/react-query";
import ProjectService from "@/services/data/project.services";
import { AxiosError } from "axios";
import { useToast } from "@/hooks/use-toast";
import { Button, Dropdown, Space } from "antd";
import { ProjectType } from "@/schemas/project.schema";
import { Ellipsis } from "lucide-react";

const HomePage = () => {
  const initialView = useContext(initialViewState);

  // get map instance
  const { map } = useMap();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [siteSelected, setSiteSelected] = useState<ProjectType>();

  const projectCollection = useQuery({
    queryKey: ["project collection"],
    queryFn: async () => {
      try {
        const { data, message } = (await ProjectService.getAllProjects()).data;

        toast({
          title: message,
          duration: 2500,
        });

        setSiteSelected(data[0]);

        return data;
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
    // Fly back to start point when redirecting or directing to home page
    if (map) {
      let center: [number, number] = [108.2772, 14.0583];

      // move to the center point
      map.flyTo({
        center: center,
        zoom: initialView.zoom,
        pitch: initialView.pitch,
        padding: 0,
      });

      if ($(".orient-marker").length < 1) {
        const el = document.createElement("div");
        el.className = "orient-marker";
        const size = 50;
        el.style.width = `${size}px`;
        el.style.height = `${size}px`;
        el.style.backgroundImage =
          "url('https://docs.mapbox.com/mapbox-gl-js/assets/pin.svg')";
        el.style.backgroundSize = "cover";
        el.style.backgroundRepeat = "no-repeat";
        el.style.cursor = "pointer";

        new mapboxgl.Marker({
          element: el,
          rotationAlignment: "horizon",
          offset: [0, -size / 2],
        })
          .setLngLat([109.1912744, 12.2442343])
          .addTo(map.getMap());
      } else {
        $(".orient-marker").fadeIn();
      }
    }
  }, [map]);

  // useEffect(() => {
  //   window.onbeforeunload = function () {
  //     return true;
  //   };

  //   return () => {
  //     window.onbeforeunload = null;
  //   };
  // }, []);

  return (
    <>
      <div className="absolute top-9 left-10 xl:w-[40%] w-1/4">
        <h1 className="project-name text-white uppercase">
          Night Time Economy
        </h1>
      </div>

      <div className="absolute bottom-[50px] left-1/2 -translate-x-1/2 px-2 py-8">
        <Space wrap>
          <Space.Compact>
            <Button
              id="fly"
              style={{
                height: "40px",
              }}
              onClick={() => {
                navigate(`/project/${siteSelected?.id}`);
              }}
            >
              Fly to {siteSelected && siteSelected.project_name}
            </Button>
            <Dropdown
              menu={{
                items: projectCollection.data?.map((pj) => ({
                  key: pj.id,
                  label: pj.project_name,
                  onClick: () => {
                    setSiteSelected(pj);
                  },
                })),
              }}
            >
              <Button
                style={{
                  height: "40px",
                  width: "40px",
                  background: "transparent",
                }}
                icon={<Ellipsis color="white" />}
              />
            </Dropdown>
          </Space.Compact>
        </Space>
      </div>
      <div className="logo__container fixed bottom-11 left-3">
        <img src={logo} />
      </div>
    </>
  );
};

export default HomePage;
