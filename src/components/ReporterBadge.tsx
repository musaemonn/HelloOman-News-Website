/** Round photo with the reporter's name and place. `name` is "নাম, মাস্কাট প্রতিনিধি". */
export default function ReporterBadge({ name, photo }: { name: string; photo: string }) {
  const at = name.indexOf(", "), who = at > 0 ? name.slice(0, at) : name, place = at > 0 ? name.slice(at + 2) : "প্রতিনিধি";
  return (
    <div className="flex items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo} alt="" width={44} height={44} className="w-11 h-11 rounded-full object-cover border-2 border-brand" />
      <span className="leading-tight"><b className="block text-foreground text-[15px]">{who}</b><span className="text-[13px]">{place}</span></span>
    </div>
  );
}
