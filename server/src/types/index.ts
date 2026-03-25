export interface Task {
  id: number
  title: string
  content: string
  date: string
  completed: number  // 0 or 1
  created_at: string
  updated_at: string
}

export interface Config {
  id: number
  key: string
  value: string
}

export interface CreateTaskDto {
  title: string
  content: string
  date: string
}

export interface UpdateTaskDto {
  title?: string
  content?: string
  completed?: number
}
