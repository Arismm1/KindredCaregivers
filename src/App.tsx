import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from '@/components/Layout'
import Home from '@/pages/Home'
import { Categories, CategoryPage } from '@/pages/Categories'
import Thread from '@/pages/Thread'
import NewThread from '@/pages/NewThread'
import SearchPage from '@/pages/SearchPage'
import { MemberPage, MyProfile } from '@/pages/Profile'
import Rules from '@/pages/Rules'
import Helpers from '@/pages/Helpers'

export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="categories" element={<Categories />} />
          <Route path="categories/:slug" element={<CategoryPage />} />
          <Route path="thread/:id" element={<Thread />} />
          <Route path="new" element={<NewThread />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="profile" element={<MyProfile />} />
          <Route path="u/:key" element={<MemberPage />} />
          <Route path="helpers" element={<Helpers />} />
          <Route path="rules" element={<Rules />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
