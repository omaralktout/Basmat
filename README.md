# Basmat Al Narjis Survey

مشروع React + Vite لاستبيان رحلة المريضة لمجمع بسمة النرجس الطبي.

## التشغيل

```bash
npm install
npm run dev
```

## البناء للإنتاج

```bash
npm run build
npm run preview
```

## الملاحظات

- التصميم RTL عربي بالكامل.
- الأسئلة موجودة في `src/surveyData.ts`.
- الإجابات تحفظ تلقائيًا في LocalStorage.
- شاشة النهاية فيها زر تحميل الإجابات JSON.
- يمكن ربط زر الإرسال لاحقًا مع API بدل تحميل JSON.
