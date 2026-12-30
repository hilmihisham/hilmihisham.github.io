import { useCuacaCity } from "./cuacaCityStore";

export default function CuacaSubtitle() {
  const city = useCuacaCity();

  return (
    <h2 className="my-4">
      It's always sunny in {city ?? "Malaysia"} |{" "}
      <a
        href="https://developer.data.gov.my/ms/realtime-api/weather"
        target="_blank"
      >
        <i className="fa-solid fa-poo-storm"></i>
      </a>
    </h2>
  );
}
