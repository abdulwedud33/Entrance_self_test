import { StudentPerformanceList } from "@/components/student-performance";

export default function AdminPerformancePage() {
  return <div className="p-6"><StudentPerformanceList base="/admin" showStream /></div>;
}
