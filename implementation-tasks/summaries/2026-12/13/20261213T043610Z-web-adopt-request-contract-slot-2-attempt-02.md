# web-adopt-request-contract 実行Summary

- Task: web-adopt-request-contract
- Worker: slot-2
- Attempt: ea642476-7116-4154-8021-d0147a559bfe
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-12-13T04:36:10.618Z

## 実行結果

Webの固定SHAと先行試験時の差分ハッシュが一致しました。指定SHAのProtocolを一時領域に展開し、標準ビルドと版情報の生成に成功しました。両リポジトリへの書き込みはありません。

## 変更Path

- なし

## 検証

- git diff --check: 成功。差分の書式エラーなし。
- git diff | shasum -a 256: 7fad2dc7b81c4f2fdf2455d832c23e902cc6a0a0f1457d67a6158bf224b86924。先行試験時と一致。
- npm run build: 指定SHAの一時コピーで成功。TypeScript 6.0.3によるコンパイルとdist/contract-revision.jsonの生成まで完了。
- 生成物と固定SHAの照合: sourceCommitは9d71a276ff390bedae86751d459a465995466416。specificationDigestはf06c86cb269281dd34f54839983afc4e0bb09eea9ac31ac587833fef41efa76c。正本の版情報と一致。生成型のscope?: "private"とWebの要求、privateRequestsの利用が一致。
- 公開エントリーポイントの読み込み確認: 初回は依存ディレクトリ直下のAjvでwireの読み込みに失敗。指定済み依存内のAjv 8.20.0を一時領域で参照し、browser-api、wire、commonすべて成功。
- 先行Worker fe888aa6のWeb検証結果を引継ぎ: 型検査成功、Lint警告15件・エラー0件、通常84件とUI643件の計727件成功、本番ビルド成功。差分ハッシュ一致のため今回の再実行なし。

## Findings

- 報告（未検証）: package.jsonの23行目とpackage-lock.jsonの11・52行目はすべて指定SHAで、その他の依存解決情報に変更なし。先行のsrc・tests計11ファイルを維持。
- 報告（未検証）: 読取専用の依存ディレクトリに残るProtocol成果物は、今回の生成物と比較するとbrowser.d.tsに旧版のquery型と説明が残っていました。JavaScript全42件とその他の型定義41件は一致しました。今回の標準ビルドでは指定SHAの正しいprivateスコープ型を確認しました。
- 報告（未検証）: 先行Web試験の結果は提供された実施記録と差分ハッシュに基づく引継ぎです。残存する依存ディレクトリだけでは、先行試験実行時の型定義の同一性までは独立に確認できません。

## Follow-up

- なし
