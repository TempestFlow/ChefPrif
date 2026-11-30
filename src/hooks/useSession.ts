// Pagrindinio puslapio sesijos logika (ND2 B-R2).
// Vienintelė puslapio dalis, kuri kalbasi su Supabase Auth.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

/** Dabartinės sesijos tokenas; kviečiamas kiekvieno generavimo metu. */
async function getAccessToken(): Promise<string | undefined> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token;
}

/**
 * Įkeliant puslapį vieną kartą patikrina sesiją: be jos nukreipia į /login,
 * o su ja išsaugo el. paštą ir iškviečia onSessionReady(accessToken).
 */
export function useSession(onSessionReady: (accessToken: string) => void) {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) {
        router.replace("/login");
        return;
      }
      setUserEmail(data.session.user.email ?? null);
      onSessionReady(data.session.access_token);
    });
  }, []);

  async function logout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  return { userEmail, logout, getAccessToken };
}
