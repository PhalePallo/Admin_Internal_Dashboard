export interface Student {
  id: string;
  application_id: string;
  surname: string;
  first_name: string;
  middle_name?: string;
  preferred_name?: string;
  date_of_birth: string;
  gender: "male" | "female" | "other" | "prefer_not_to_say";
  home_language: string;
  id_number: string;
  previous_grade?: string;
  grade_applied_for?: string;
  previous_school?: string;
  email?: string;
  phone?: string;
  created_at: string;
  updated_at: string;
  monthly_fee?: number;
  user_id?: string;
}

export interface RecentStudentRecord {
  id: string;
  first_name: string;
  surname: string;
  grade_applied_for?: string | null;
  created_at?: string | null;
}

export interface BillingLearner {
  id: string;
  guardian_id: string | null;
  first_name: string;
  last_name: string;
  status: "active" | "inactive" | "graduated";
  school_id: string;
  created_at: string;
  updated_at: string;
}

export interface BillingStudent {
  student_id: number;
  surname: string;
  name: string;
  gender: string | null;
  id_number: string;
  address: string | null;
  accession_number: string | null;
  grade: string | null;
  parent_id: number | null;
}

export interface CreateStudentDTO {
  application_id: string;
  surname: string;
  first_name: string;
  middle_name?: string;
  preferred_name?: string;
  date_of_birth: string;
  gender: "male" | "female" | "other" | "prefer_not_to_say";
  home_language: string;
  id_number: string;
  previous_grade?: string;
  grade_applied_for?: string;
  previous_school?: string;
  email?: string;
  phone?: string;
  monthly_fee?: number;
  user_id?: string;
}

export interface UpdateStudentDTO {
  surname?: string;
  first_name?: string;
  middle_name?: string;
  preferred_name?: string;
  date_of_birth?: string;
  gender?: "male" | "female" | "other" | "prefer_not_to_say";
  home_language?: string;
  id_number?: string;
  previous_grade?: string;
  grade_applied_for?: string;
  previous_school?: string;
  email?: string;
  phone?: string;
  monthly_fee?: number;
  user_id?: string;
}
