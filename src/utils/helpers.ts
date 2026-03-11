// Standard API response format
export const successResponse = (
  res: any,
  message: string,
  data?: any,
  statusCode: number = 200
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data: data || null,
  })
}

export const errorResponse = (
  res: any,
  message: string,
  statusCode: number = 400
) => {
  return res.status(statusCode).json({
    success: false,
    message,
  })
}

// Add days to a date
export const addDays = (date: Date, days: number): Date => {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

// Add hours to a date
export const addHours = (date: Date, hours: number): Date => {
  const result = new Date(date)
  result.setHours(result.getHours() + hours)
  return result
}

// Check if date is expired
export const isExpired = (date: Date): boolean => {
  return new Date() > date
}