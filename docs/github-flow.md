# Tata Kelola Repositori dan GitHub Flow

Dokumen ini mencatat aturan kerja tim pada repositori
`tif2001-highfivetech-usahajahit`.

## Branch

- `main` adalah branch utama dan tidak boleh menerima push langsung.
- Pekerjaan dilakukan pada branch `feat/...`, `fix/...`, atau `chore/...`
  yang dibuat dari `main`.
- Setiap perubahan masuk ke `main` melalui Pull Request.

## Branch Protection untuk `main`

Pengaturan berikut diterapkan oleh pemilik repositori melalui
**Settings → Branches → Branch protection rules**:

- Require a pull request before merging.
- Require approvals: minimal 1 approval.
- Dismiss stale pull request approvals when new commits are pushed.
- Require review from Code Owners apabila berkas `CODEOWNERS` digunakan.
- Do not allow bypassing the above settings.

## Commit dan Pull Request

- Pesan commit mengikuti Conventional Commits, misalnya
  `chore(devops): add repository governance templates`.
- Pull Request menggunakan template pada
  `.github/pull_request_template.md`.
- Pull Request menautkan Issue terkait dan melampirkan bukti pengujian.
- Reviewer memberikan komentar yang membangun sebelum memberikan approval.

## Keamanan Kredensial

- Berkas `.env` asli, token, dan password tidak boleh di-commit.
- Hanya berkas `.env.example` tanpa nilai rahasia yang disimpan di
  repositori.
- Folder `node_modules/` dan hasil build tidak disimpan di repositori;
  dependency dipasang kembali dari `package.json` dan `package-lock.json`.
- Apabila kredensial pernah ter-commit, kredensial tersebut harus diganti
  (rotasi), karena menghapus berkas dari commit terbaru tidak menghapus
  riwayat Git sebelumnya.
