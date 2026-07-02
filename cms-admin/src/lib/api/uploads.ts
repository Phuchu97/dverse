import { cmsApi } from './client'

export const uploadsApi = {
  upload: (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return cmsApi.post<{ url: string; objectKey: string; fileName: string }>(
      '/uploads',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    )
  },
}
