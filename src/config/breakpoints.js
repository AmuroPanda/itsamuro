// Sumber tunggal definisi perangkat. Dipakai CSS runtime dan Edit Layout.
// Rentang tidak saling tumpang tindih, sehingga isolasi perangkat terjamin.

export const DEVICES = [
  {
    id: "desktop",
    label: "Desktop",
    min: 1025,
    max: 3840,
    initial: 1440,
    presets: [1920, 1440, 1280, 1100],
  },
  {
    id: "tablet",
    label: "Tablet",
    min: 601,
    max: 1024,
    initial: 820,
    presets: [1024, 820, 768, 640],
  },
  {
    id: "mobile",
    label: "Mobile",
    min: 320,
    max: 600,
    initial: 390,
    presets: [430, 390, 375, 320],
  },
];

export const DEVICE_IDS = DEVICES.map((device) => device.id);

export const MEDIA_QUERIES = {
  desktop: "(min-width: 1025px)",
  tablet: "(min-width: 601px) and (max-width: 1024px)",
  mobile: "(max-width: 600px)",
};

export function getDevice(id) {
  return DEVICES.find((device) => device.id === id) || DEVICES[0];
}