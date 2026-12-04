import { AuthLayout } from "@/components/auth-layout";
import Link from "next/link";
import { RecoveryForm } from "./recovery-form";
export default function Page() { return <AuthLayout title="ลืมรหัสผ่าน" description="กรอกอีเมลของบัญชี เพื่อรับลิงก์ตั้งรหัสผ่านใหม่"><RecoveryForm/><Link href="/login" className="mt-6 block text-center text-sm text-teal-700">กลับไปเข้าสู่ระบบ</Link></AuthLayout>; }
