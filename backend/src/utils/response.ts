import { Response } from 'express'

export interface ApiResponse<T = any> {
  code: number
  message: string
  data?: T
}

export const success = <T>(res: Response, data?: T, message = 'success') => {
  res.json({
    code: 200,
    message,
    data
  })
}

export const error = (res: Response, message: string, code = 500) => {
  res.status(code).json({
    code,
    message
  })
}

export const pagination = <T>(res: Response, data: T[], total: number, page: number, pageSize: number) => {
  res.json({
    code: 200,
    message: 'success',
    data: {
      list: data,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize)
      }
    }
  })
}
