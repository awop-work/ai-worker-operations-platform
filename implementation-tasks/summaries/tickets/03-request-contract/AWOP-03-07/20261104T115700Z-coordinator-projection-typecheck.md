# Approved Public Projection の追加型検査

`npm run typecheck:control-plane-tests` が終了コード0で成功した。実行後の SHA-256 は projection source が `24c201a5c2b728b99fc5d98fcccbe026cfa1370ec41272f2928c816f751c2745`、Request API source が `155545add70f12bdfdf2e3732576ce128184cc6b622c09d74c2cbf884a304361`。

関連する4つの unit test ファイルをまとめて再実行し、40件すべて成功、失敗・skip なし。上記2つの source と4つの test は実行前後で SHA-256 が一致した。test の順の hash は `a613ab8004a27944e4382d283486ffc7d31bbd04f4beed3df01bf3b0d755f81f`、`6c71d56a5587f53c574d27dd6139c9a51dcfd394b92a3a55ba8eac87a94bc6ae`、`d95795e13ec86ae025b979cbc1803a9aeeefb5a0bfd44cbd1a4b7e456c481b1d`、`ec021c90bc6585fd6411ea4b115e8fb933297b9af34759f9c3c13d7ca954b120`。ESLint、差分検査の成功は作業報告に記録されている。

注入ポートの結果の扱いはレビュー済みであり、実DB・socket・ブラウザーを使う最終検証は未実施。
