import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { Member } from "@/types/fitness";

const MemberCard = ({ member }: { member: Member }) => {
  return (
    <Link
      to={`/members/${member.id}`}
      className="glass-card p-5 flex items-center gap-4 hover:border-primary/30 transition-all duration-300 group"
    >
      <div className="w-12 h-12 rounded-full gradient-primary flex items-center justify-center text-sm font-bold text-primary-foreground shrink-0">
        {member.avatar}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h3 className="font-display font-semibold text-foreground">{member.name}</h3>
          <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">{member.goal}</span>
        </div>
        <p className="text-sm text-muted-foreground mt-1">
          {member.sessions}회 수업 · 마지막 방문 {member.lastVisit}
        </p>
      </div>
      <div className="flex items-center gap-4 shrink-0">
        <div className="text-right">
          <p className={`text-sm font-medium ${member.muscleChange >= 0 ? "text-success" : "text-destructive"}`}>
            근육 {member.muscleChange >= 0 ? "+" : ""}{member.muscleChange}kg
          </p>
          <p className={`text-sm font-medium ${member.fatChange <= 0 ? "text-success" : "text-destructive"}`}>
            체지방 {member.fatChange >= 0 ? "+" : ""}{member.fatChange}%
          </p>
        </div>
        <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
      </div>
    </Link>
  );
};

export default MemberCard;
