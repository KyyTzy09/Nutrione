import { useEffect, useState } from "react";
import validateToken from "@/common/lib/validateToken";
import { getCookies } from "@/lib/cookie";
import { UserModel } from "@/common/model/user";

export const useCurrentUser = () => {
  const [user, setUser] = useState<UserModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const token = await getCookies();
        if (!token) {
          setError('No token found');
          setLoading(false);
          return;
        }
        const userData = await validateToken(token);
        if (userData) {
          setUser(userData);
        } else {
          setError('Invalid token');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch user');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  return { user, loading, error };
};
