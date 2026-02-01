import { DoctorChatRoomDto } from "@/common/dto/doctorChatDto";
import React from "react";


export const ChatSidebar: React.FC<{
  messages: DoctorChatRoomDto[];
  activeDoctor: string;
  onChatClick: (message: string) => void;
}> = ({ messages, activeDoctor, onChatClick }) => {
  return (
    <div className="bg-white rounded-xl border border-gray-100 p-4">
      <h2 className="text-lg font-bold text-gray-900 mb-4">Pesan</h2>

      <div className="space-y-3">
        {messages.map((message) => (
          <div
            key={message.ID}
            onClick={() => onChatClick(message.ID)}
            className={`flex gap-3 p-3 rounded-lg transition cursor-pointer ${activeDoctor === message.doctor_id
              ? "bg-gray-100"
              : "hover:bg-gray-50"
              }`}
          >
            <div className="w-10 h-10 bg-blue-200 rounded-full shrink-0" />

            <div className="flex-1 min-w-0">
              <div className="flex justify-between text-sm">
                <span className="font-semibold truncate">
                  {message.doctor?.full_name}
                </span>
                <span className="text-gray-400">{message.CreatedAt}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
