import { User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

/** The photo of a member, or the first letter of the name. */
export function MemberAvatar({
  name,
  photo,
  className,
}: {
  name?: string | null;
  photo?: string | null;
  className?: string;
}) {
  const [letter] = name?.trim() ?? "";
  return (
    <Avatar aria-hidden="true" className={className}>
      {photo && <AvatarImage alt="" src={photo} />}
      <AvatarFallback>
        {letter?.toUpperCase() ?? <User className="size-1/2" />}
      </AvatarFallback>
    </Avatar>
  );
}
