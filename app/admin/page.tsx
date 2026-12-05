import {redirect} from "next/navigation";
import {getSession} from "@/lib/auth";
import Manager from "./manager";
export const dynamic="force-dynamic";
export default async function Admin(){
 const user=await getSession();
 if(!user)redirect("/login");
 return <main className="admin-page"><Manager role={user.role} userName={user.name}/></main>;
}
