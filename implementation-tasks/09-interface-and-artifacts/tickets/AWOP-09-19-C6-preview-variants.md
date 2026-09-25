# AWOP-09-19-C6: 複数状態のローカルPreview Fixture

- 状態：IN_PROGRESS
- 優先度：P1
- 見積もり：3人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2
- 親：AWOP-09-19
- 依存：AWOP-09-18
- 所有Repository：`awop-web`

## 目的

現在の単調なサンプルDataに代え、Task・承認・Roleの主要状態を実画面で確認できるローカルPreviewを再現可能にする。

## Write Scope

- `tests/preview/`
- `tsconfig.preview.json`
- `package.json`（Preview起動Scriptのみ）

## 対象

- [ ] Project参加者、現在利用者、Project Admin／Member／Viewerの切り替えを用意する
- [ ] Taskの担当／未担当、依存、競合、Group、Queue、WAITING、Runner／Gate、Map／Artifact／Evidence／Validation、コメントの内容ありと空を用意する
- [ ] 承認対象を複数件用意し、選択切り替えで対象・根拠・入力が変わることを確認できる
- [ ] Fixtureは架空の識別子だけを使い、実Credential／Raw Log／Repository内容を含めない

## 対象外

- 本番API、DB、認可の代用、永続化されたDemo Data
- 本番BuildへPreview Fixtureを混入させること

## 受け入れ条件

- [ ] 1つの明示CommandでローカルPreviewを再現できる
- [ ] 役割と複数状態をURLまたは画面操作で切り替えられ、内容あり／空／失敗を確認できる
- [ ] Fixture SourceはTypeScriptで型検査対象となり、秘密情報と外部接続を含まない

## 検証

- [ ] Preview型検査、対象Fixture Test、`git diff --check`
- [ ] CoordinatorのChromeでTask・Gate・Role切り替えを確認
