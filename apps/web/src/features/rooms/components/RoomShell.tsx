import RoomChrome, { type RoomChromeProps } from "./RoomChrome";

/** Subject frame (a thin wrapper so the layout stays a server component). */
export default function RoomShell(props: RoomChromeProps) {
  return <RoomChrome {...props} />;
}
