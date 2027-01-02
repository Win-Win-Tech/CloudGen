import { VEHICLE_ANPR_DEMOS } from "@/lib/vehicleAnprVideo";

export function VehicleAnprVideo({
  heading = "Mobile ANPR reads the plate from a photo",
}: {
  heading?: string;
}) {
  return (
    <section
      id="vehicle-anpr-video"
      className="border-y border-[var(--line)] bg-white py-10 sm:py-12"
      aria-labelledby="vehicle-anpr-video-heading"
    >
      <div className="shell">
        <p className="eyebrow">How the system works</p>
        <h2
          id="vehicle-anpr-video-heading"
          className="display mt-2 text-3xl font-extrabold sm:text-4xl"
        >
          {heading}
        </h2>
        <p className="mt-3 max-w-3xl text-[var(--steel)] leading-relaxed">
          In the Guards mobile app, a guard opens Visitor Registration, takes a
          photo of the vehicle plate, and SmartPatrol fills the Vehicle Number
          field automatically. These clips show that mobile ANPR step for a car
          and a two-wheeler.
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {VEHICLE_ANPR_DEMOS.map((demo) => (
            <figure
              key={demo.id}
              className="rounded-xl border border-[var(--line)] bg-[#f7fafc] p-4"
            >
              <video
                className="mx-auto aspect-[386/850] w-full max-w-[280px] rounded-lg bg-black"
                controls
                playsInline
                preload="metadata"
                poster={demo.poster}
                width={386}
                height={850}
              >
                <source src={demo.src} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
              <figcaption className="mt-3 text-sm leading-relaxed text-[var(--steel)]">
                <span className="block font-bold text-[var(--navy)]">
                  {demo.title}
                </span>
                {demo.caption}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
