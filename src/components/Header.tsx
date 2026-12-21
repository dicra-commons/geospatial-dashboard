import React from "react";
import { Menu } from "lucide-react";
import dicra from "../assets/image/dicra.svg";

interface HeaderProps {
  onOpenModal: (type: "methodology" | "analytics") => void;
}

const Header: React.FC<HeaderProps> = ({ onOpenModal }) => {
  return (
    <header className="flex items-center justify-between p-4 shadow bg-white">
      <div className="flex items-center gap-3">
        <div className="w-30"><img src={dicra} /></div>
        <h1 className="text-xl font-semibold">Climate Dashboard</h1>
      </div>
      <nav className="flex items-center gap-6">
        <button
          className="text-gray-700 hover:text-black"
          onClick={() => onOpenModal("methodology")}
        >
          Methodology
        </button>
        <button
          className="text-gray-700 hover:text-black"
          onClick={() => onOpenModal("analytics")}
        >
          Analytics
        </button>
        <Menu className="cursor-pointer" />
      </nav>
    </header>
  );
};

export default Header;
