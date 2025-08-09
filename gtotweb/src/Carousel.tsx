import React from "react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";

import { CanvasContent } from "./Canvas";



export function CarouselC() {
  const [api, setApi] = React.useState<CarouselApi>();
  const [current, setCurrent] = React.useState(0);
  const [hoveredid, setHoveredId] = React.useState<string | null>(null);
  const [clickedId, setClickedId] = React.useState<string | null>(null);
  const [count, setCount] = React.useState(0);
  React.useEffect(() => {
    if (!api) {
      return;
    }

    console.log(hoveredid);
    setCount(api.scrollSnapList().length);
    setCurrent(api.selectedScrollSnap());
    api.scrollTo(4);
    setCurrent(4);
    api.on("select", () => {
      setCurrent(api.selectedScrollSnap());
    });
  }, [api]);
  return (
    <div
      style={{
        background:
          "radial-gradient(circle at center, #1b2735 0%, #090a0f 100%)",
      }}
      className="absolute inset-0 flex items-center justify-center bg-gray-500 flex-col"
    >
      <Carousel
        onLoad={() => {
          setCurrent(5);
        }}
        className="w-full h-full radial-gradient(circle at center, #1b2735 0%, #090a0f 100%) max-w-full overflow-hidden flex items-center"
        opts={{ align: "center", loop: true }}
        setApi={setApi}
      >
        {current == null ? null : (
          <CarouselContent className="gap-4">
            {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
              <CarouselItem
                key={idx}
                onLoad={() => {
                  setCount((prev) => prev + 1);
                }}
                className={
                  current == idx
                    ? "flex flex-col-reverse items-center justify-center basis-1/3 w-fill h-fill relative"
                    : "flex flex-col-reverse items-center justify-center opacity-2 basis-1/3 w-fill h-fill relative"
                }
                style={
                  current == idx
                    ? { height: "100vh", gap: "1rem" }
                    : {
                        transition: "ease-in-out",
                        transitionDuration: "100",
                        top: `${-50 * Math.abs(current - idx)}px`,
                        opacity: `${1 - 0.4 * Math.abs(current - idx)}`,
                        height: "50vh",
                      }
                }
              >
                <CanvasContent
                  hoveredId={hoveredid}
                  setHoveredId={setHoveredId}
                  clickedId={clickedId}
                  setClickedId={setClickedId}
                  rotate={current === idx ? false : false}
                  url="models/book.glb"
                />
                {current == idx ? (
                  <div className="relative text-center text-white">
                    <h2 className="text-2xl font-bold">
                      {`Zımbırtı ${idx + 1}`}
                    </h2>
                  </div>
                ) : null}
              </CarouselItem>
            ))}
          </CarouselContent>
        )}
      </Carousel>
      {clickedId ? (
        <div className="text-white absolute bottom-5 left-1/4 right-1/4 top-3/5 flex justify-center p-4 text-center items-center rounded-xl">
          <h1 className="text-center text-2xl font-bold"> {clickedId}</h1>
        </div>
      ) : null}
    </div>
  );
}
