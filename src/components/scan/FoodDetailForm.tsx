"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Save } from "lucide-react";
import { useAddUserMeals } from "@/hooks/useUserMeal";
import { UserMealTime } from "@/common/dto/usermealtimeDto";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

interface NutritionValue {
  calories: number;
  protein: number;
  fat: number;
  carbohydrate: number;
}

interface FoodFormData {
  foodName: string;
  portion: number;
  time: { title: string; value: UserMealTime | "" };
}

interface FoodDetailFormProps {
  nutrition: NutritionValue;
  defaultFoodName?: string;
}

const mealOptions: { text: string; value: UserMealTime }[] = [
  { text: "Makan Pagi", value: "BREAKFAST" },
  { text: "Makan Siang", value: "LUNCH" },
  { text: "Makan Malam", value: "DINNER" },
  { text: "Camilan", value: "SNACK" },
];

export function FoodDetailForm({
  nutrition,
  defaultFoodName = "",
}: FoodDetailFormProps) {
  const router = useRouter();
  const { mutate: addUserMeal, isPending } = useAddUserMeals({
    onSuccess: () => {
      router.push("/dashboard/riwayatharian");
      router.refresh();
    },
  });

  const [formData, setFormData] = useState<FoodFormData>({
    foodName: defaultFoodName,
    portion: 1,
    time: { title: "", value: "" },
  });

  const [showMealDropdown, setShowMealDropdown] = useState(false);

  // Sync AI-detected food name once loaded
  useEffect(() => {
    if (defaultFoodName && !formData.foodName) {
      setFormData((prev) => ({ ...prev, foodName: defaultFoodName }));
    }
  }, [defaultFoodName, formData.foodName]);

  const handleSubmit = () => {
    if (!formData.foodName.trim()) {
      toast.error("Nama makanan wajib diisi");
      return;
    }

    if (!formData.time.value) {
      toast.error("Silakan pilih waktu makan");
      return;
    }

    addUserMeal({
      food_name: formData.foodName.trim(),
      portion: formData.portion || 1,
      time: formData.time.value,
      calories: nutrition.calories,
      protein: nutrition.protein,
      fat: nutrition.fat,
      carbohydrate: nutrition.carbohydrate,
    });
  };

  return (
    <div className="rounded-3xl bg-white border border-border/80 p-6 shadow-[0_6px_24px_rgba(20,20,19,0.04)] space-y-5">
      <div>
        <h3 className="text-lg font-extrabold text-[#141413]">
          Konfirmasi & Simpan Makanan
        </h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          Sesuaikan nama atau porsi sebelum dimasukkan ke riwayat harianmu.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
            Nama Makanan
          </label>
          <input
            type="text"
            value={formData.foodName}
            onChange={(e) =>
              setFormData({ ...formData, foodName: e.target.value })
            }
            className="w-full h-11 px-4 bg-[#F6F6F3] border border-border rounded-xl text-sm font-medium text-[#141413] outline-none focus:border-[#141413] transition-colors"
            placeholder="Contoh: Nasi Gudeg Komplit"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
              Jumlah Porsi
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
              className="w-full h-11 px-4 bg-[#F6F6F3] border border-border rounded-xl text-sm font-semibold text-[#141413] tabular-nums outline-none focus:border-[#141413] transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
              Waktu Makan
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowMealDropdown((v) => !v)}
                className="w-full h-11 px-4 bg-[#F6F6F3] border border-border rounded-xl text-sm font-medium text-[#141413] flex justify-between items-center cursor-pointer hover:border-[#141413]/40 transition-colors"
              >
                <span className={formData.time.title ? "text-[#141413]" : "text-muted-foreground"}>
                  {formData.time.title || "Pilih waktu makan"}
                </span>
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              </button>

              {showMealDropdown && (
                <div className="absolute mt-1.5 w-full bg-white border border-border rounded-2xl shadow-lg overflow-hidden z-20">
                  {mealOptions.map(({ text, value }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        setFormData({
                          ...formData,
                          time: { title: text, value },
                        });
                        setShowMealDropdown(false);
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm font-medium text-[#141413] hover:bg-[#FFE766]/40 transition-colors cursor-pointer"
                    >
                      {text}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={() => router.push("/dashboard/scanmakanan")}
            className="h-12 sm:w-36 bg-[#ECECE8] hover:bg-[#E2E2DC] rounded-2xl text-sm font-bold text-[#141413] transition-colors cursor-pointer"
          >
            Kembali
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isPending}
            className="flex-1 h-12 bg-[#FFE766] border border-[#F0D75A] hover:bg-[#F5D63D] disabled:opacity-60 rounded-2xl text-sm font-extrabold text-[#141413] flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Save className="w-4 h-4" strokeWidth={2.3} />
            {isPending ? "Menyimpan..." : "Simpan ke Riwayat Harian"}
          </button>
        </div>
      </div>
    </div>
  );
}
