export type SerialPortLike = {
  open: (options: { baudRate: number }) => Promise<void>;
  close: () => Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
};

export function isWebSerialSupported(): boolean {
  return typeof navigator !== "undefined" && "serial" in navigator;
}

export async function requestEsp8266Port(): Promise<SerialPortLike> {
  const nav = navigator as Navigator & {
    serial: { requestPort: () => Promise<SerialPortLike> };
  };
  return nav.serial.requestPort();
}
