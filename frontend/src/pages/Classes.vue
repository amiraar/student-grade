<script setup>
import PageEnter from '../components/PageEnter.vue'
import LoadError from '../components/LoadError.vue'
import { onMounted, ref } from 'vue'
import ListPager from '../components/ListPager.vue'
import api, { errorMessage } from '../lib/api.js'
import { latestRequest } from '../lib/latest.js'

const trackLoad = latestRequest()
const classes = ref([])
const meta = ref({ total: 0 })
const page = ref(1)
const search = ref('')
const form = ref({ name: '', academic_year: '', semester: 1 })
const error = ref('')
const loaded = ref(false)
const loadError = ref('')

const load = async () => {
  const isNewest = trackLoad()
  try {
    const res = await api.get('/classes', { params: { search: search.value, page: page.value } })
    if (!isNewest()) return
    classes.value = res.data.data
    meta.value = res.data
    loaded.value = true
    loadError.value = ''
  } catch (err) {
    // An older request failing says nothing about the list on screen
    if (!isNewest()) return
    loadError.value = errorMessage(err, 'Gagal memuat daftar kelas.')
  }
}

// A new search or a new class starts again from the first page
const reload = () => {
  page.value = 1
  return load()
}

const goToPage = (value) => {
  page.value = value
  load()
}

const submit = async () => {
  error.value = ''
  try {
    await api.post('/classes', form.value)
  } catch (err) {
    error.value = errorMessage(err, 'Gagal menyimpan kelas.')
    return
  }
  form.value = { name: '', academic_year: '', semester: 1 }
  await reload()
}

onMounted(load)
</script>

<template>
  <PageEnter class="space-y-6">
    <section class="card p-4 md:p-8">
      <h1 class="section-title mb-4">Daftar Kelas</h1>
      <LoadError class="mb-3" :message="loadError" />
      <div class="grid gap-4 md:grid-cols-[2fr_1fr]">
        <div class="space-y-3">
          <input v-model="search" @input="reload" placeholder="Cari kelas" class="input" />
          <div class="grid gap-3">
            <RouterLink v-for="item in classes" :key="item.id" :to="`/classes/${item.id}`" class="rounded-2xl border border-slate-100 bg-white p-4 hover:border-amber-200">
              <p class="font-semibold text-slate-900">{{ item.name }}</p>
              <p class="text-sm text-slate-600">{{ item.academic_year }} · Semester {{ item.semester }}</p>
            </RouterLink>
            <p v-if="loaded && !classes.length" class="text-sm text-slate-500">Belum ada kelas.</p>
          </div>
          <ListPager :meta="meta" @go="goToPage" />
        </div>
        <div class="rounded-2xl border border-slate-100 bg-slate-50 p-4">
          <h2 class="text-lg font-semibold mb-3">Tambah Kelas</h2>
          <div class="space-y-3">
            <label class="block text-sm text-slate-600">
              Nama
              <input v-model="form.name" placeholder="Nama kelas" class="input" />
            </label>
            <label class="block text-sm text-slate-600">
              Tahun
              <input v-model="form.academic_year" placeholder="Tahun ajaran (contoh: 2025/2026)" class="input" />
            </label>
            <label class="block text-sm text-slate-600">
              Semester
              <select v-model="form.semester" class="input">
                <option :value="1">Semester 1</option>
                <option :value="2">Semester 2</option>
              </select>
            </label>
            <button class="btn w-full" @click="submit">Simpan</button>
            <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
          </div>
        </div>
      </div>
    </section>
  </PageEnter>
</template>
