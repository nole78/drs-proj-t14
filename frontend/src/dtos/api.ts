// Every JSON response from the backend wraps its content in `data`
export type ApiResponse<T> = {
  data: T
}
