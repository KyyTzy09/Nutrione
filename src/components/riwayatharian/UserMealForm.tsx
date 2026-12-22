"use client";

import { useState, useRef, useEffect } from "react";
import { Plus, Loader2, ChevronDown, Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useAddUserMeals } from "@/hooks/useUserMeal";
import { UserMealTime } from "@/common/dto/usermealtimeDto";
import toast from "react-hot-toast";

interface FormData {
  foodName: string;
  portion: number;
  calories: string;
  protein: string;
  fat: string;
  carbohydrate: string;
  time: UserMealTime;
}

interface UserMealFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

const mealOptions: { text: string; value: UserMealTime }[] = [
  { text: "Makan Pagi", value: "BREAKFAST" },
  { text: "Makan Siang", value: "LUNCH" },
  { text: "Makan Malam", value: "DINNER" },
  { text: "Camilan", value: "SNACK" },
];

export function UserMealForm({ onSuccess, onCancel }: UserMealFormProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [formData, setFormData] = useState<FormData>({
    foodName: "",
    portion: 1,
    calories: "",
    protein: "",
    fat: "",
    carbohydrate: "",
    time: "LUNCH",
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const { mutate: addUserMeal, isPending } = useAddUserMeals({
    onSuccess: () => {
      setFormData({
        foodName: "",
        portion: 1,
        calories: "",
        protein: "",
        fat: "",
        carbohydrate: "",
        time: formData.time,
      });
      onSuccess?.();
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.foodName.trim()) {
      toast.error("Nama makanan wajib diisi");
      return;
    }

    addUserMeal({
      food_name: formData.foodName.trim(),
      portion: formData.portion || 1,
      time: formData.time,
      calories: Number(formData.calories) || 0,
      protein: Number(formData.protein) || 0,
      fat: Number(formData.fat) || 0,
      carbohydrate: Number(formData.carbohydrate) || 0,
    });
  };

  const selectedLabel =
    mealOptions.find((opt) => opt.value === formData.time)?.text ??
    "Pilih waktu makan";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
          Nama Makanan
        </label>
        <input
          type="text"
          value={formData.foodName}
          onChange={(e) =>
            setFormData({ ...formData, foodName: e.target.value })
          }
          placeholder="Contoh: Nasi Goreng Ayam"
          className="w-full h-11 rounded-xl border border-border bg-[#F6F6F3] px-3.5 text-sm font-medium text-[#141413] placeholder:text-muted-foreground outline-none focus:border-[#141413] focus:bg-white transition-colors"
        />
      </div>

      {/* Nutrition Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Kalori (kkal)
          </label>
          <input
            type="number"
            min={0}
            value={formData.calories}
            onChange={(e) =>
              setFormData({ ...formData, calories: e.target.value })
            }
            placeholder="0"
            className="w-full h-10 rounded-xl border border-border bg-[#F6F6F3] px-3 text-sm font-semibold text-[#141413] tabular-nums outline-none focus:border-[#141413] focus:bg-white transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Protein (g)
          </label>
          <input
            type="number"
            min={0}
            value={formData.protein}
            onChange={(e) =>
              setFormData({ ...formData, protein: e.target.value })
            }
            placeholder="0"
            className="w-full h-10 rounded-xl border border-border bg-[#F6F6F3] px-3 text-sm font-semibold text-[#141413] tabular-nums outline-none focus:border-[#141413] focus:bg-white transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Karbohidrat (g)
          </label>
          <input
            type="number"
            min={0}
            value={formData.carbohydrate}
            onChange={(e) =>
              setFormData({ ...formData, carbohydrate: e.target.value })
            }
            placeholder="0"
            className="w-full h-10 rounded-xl border border-border bg-[#F6F6F3] px-3 text-sm font-semibold text-[#141413] tabular-nums outline-none focus:border-[#141413] focus:bg-white transition-colors"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Lemak (g)
          </label>
          <input
            type="number"
            min={0}
            value={formData.fat}
            onChange={(e) => setFormData({ ...formData, fat: e.target.value })}
            placeholder="0"
            className="w-full h-10 rounded-xl border border-border bg-[#F6F6F3] px-3 text-sm font-semibold text-[#141413] tabular-nums outline-none focus:border-[#141413] focus:bg-white transition-colors"
          />
        </div>
      </div>

      {/* Time Custom Dropdown & Portion */}
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2" ref={dropdownRef}>
          <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Waktu Makan
          </label>
          <div className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((v) => !v)}
              className={`flex w-full h-10 items-center justify-between rounded-xl border px-3.5 text-sm font-bold text-[#141413] transition-colors cursor-pointer ${
                dropdownOpen
                  ? "border-[#141413] bg-white"
                  : "border-border bg-[#F6F6F3] hover:border-[#141413]/40"
              }`}
            >
              <span>{selectedLabel}</span>
              <ChevronDown
                className={`h-4 w-4 text-muted-foreground transition-transform duration-150 ${
                  dropdownOpen ? "rotate-180 text-[#141413]" : ""
                }`}
              />
            </button>

            <AnimatePresence>
              {dropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14 }}
                  className="absolute left-0 right-0 mt-1.5 z-30 rounded-2xl border border-border bg-white p-1.5 shadow-[0_12px_28px_rgba(20,20,19,0.12)]"
                >
                  {mealOptions.map((opt) => {
                    const active = opt.value === formData.time;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setFormData({ ...formData, time: opt.value });
                          setDropdownOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-bold transition-colors cursor-pointer ${
                          active
                            ? "bg-[#FFE766] text-[#141413]"
                            : "text-[#141413] hover:bg-[#F6F6F3]"
                        }`}
                      >
                        <span>{opt.text}</span>
                        {active && (
                          <Check className="h-4 w-4 text-[#141413]" strokeWidth={2.5} />
                        )}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
            Porsi
          </label>
          <input
            type="number"
            min={1}
            value={formData.portion}
            onChange={(e) =>
              setFormData({
                ...formData,
                portion: Math.max(1, Number(e.target.value) || 1),
              })
            }
            className="w-full h-10 rounded-xl border border-border bg-[#F6F6F3] px-3 text-center text-sm font-bold text-[#141413] tabular-nums outline-none focus:border-[#141413] focus:bg-white transition-colors"
          />
        </div>
      </div>

      {/* Modal Action Buttons */}
      <div className="flex items-center justify-end gap-2.5 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="h-11 rounded-2xl bg-[#ECECE8] hover:bg-[#E2E2DC] px-5 text-sm font-bold text-[#141413] transition-colors cursor-pointer"
          >
            Batal
          </button>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex h-11 flex-1 sm:flex-none items-center justify-center gap-2 rounded-2xl bg-[#FFE766] border border-[#F0D75A] px-6 text-sm font-extrabold text-[#141413] hover:bg-[#F5D63D] disabled:opacity-60 transition-colors cursor-pointer"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" strokeWidth={2.5} />
          )}
          {isPending ? "Menyimpan..." : "Simpan Makanan"}
        </button>
      </div>
    </form>
  );
}
