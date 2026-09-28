# AWOP-09-19-C39-D0: Task詳細の着手可否と関連リンク

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2、利用者の2026-09-27画面指摘
- 親：AWOP-09-19-C39
- 依存：AWOP-09-19-C38
- 所有Repository：`awop-web`

## 目的

Task詳細の進行と関連情報を、着手可否・必要な判断・実在する成果への導線として利用者が理解できるよう整理する。

## Write Scope

- `src/app/project-dashboard/project-dashboard.tsx`（Task Detailと関連表示Helperに限る）
- `src/app/project-dashboard/project-dashboard.module.css`（Task Detailに限る）
- `src/app/project-dashboard/project-dashboard-logic.ts`（着手可否・表示LabelのPure Helperに限る）
- `tests/project-dashboard/`（Task DetailのRender／Interaction Testに限る）

## 対象

- [ ] 進行情報からQueueの数値順番、内部工程、冗長な次操作を除き、着手可否と該当する解除条件を表示する
- [ ] 競合・待機・Runner・承認の情報を進行情報へ統合し、別の「競合・待機」「実行環境と承認」「操作状態」Sectionを外す
- [ ] 受領・再開・中止の可否を利用者向け状態として示し、詳細に必要な理由だけを添える
- [ ] 依存・関連Taskを同じProjectのTask詳細へリンクし、Task一覧へ戻るリンクを加える
- [ ] 構成・成果物・確認記録は意味が分かる日本語で整理し、実際に作成・検証されたCommit／PR参照がある場合だけリンクする
- [ ] Task概要・コメント・Cancel後の失敗回復の既存操作を保ち、不要な補助文と英語の二重見出しを外す

## 対象外

- 新しいTask API／DB／PR Metadataの生成、存在しないURLの推測、手動Finalizer Component（C32-D1）
- 統合確認・構成変更判断のModal化（C39-D1）

## 受け入れ条件

- [ ] Taskの着手可否と解除条件を一覧でき、Queue順位・内部工程・重複Sectionなしで判断できる
- [ ] 関連Taskと既存PRのリンク先が正しいProject／実在する対象で、戻る導線がある
- [ ] 空の構成・成果物・確認記録では架空のPRや根拠を表示しない
- [ ] Keyboardと390px／768px／1440pxで進行情報・リンクを利用できる

## 検証

- [ ] Task Detail Render／Interaction Test、Typecheck、Lint、Build、`git diff --check`
- [ ] CoordinatorのChromeで内容あり・待機・競合・Emptyと3幅を確認

## 実装メモ

C38と同じSource Fileを使うため、C38の実体化と受入後に開始する。C32-D1のComponent／Route Scopeとは分ける。

## Coordinator Review（attempt-01）

5 Pathの差分、Typecheck、Lint、Build、Task詳細Render 29件、Logic 14件、Repository Test 13件、差分検査を確認。ChromeではTask一覧へ戻る導線、依存Taskリンク、進行情報への競合・待機・Runner・承認の統合と3幅の横はみ出しなしを確認した。一方、未割当WAITING Taskでは着手可否が非表示であり、Task概要と構成・成果物の補助説明文、承認の「確認内容／種類」重複が残る。受入条件に合わせて修正を依頼し、IN_PROGRESSを維持する。

## Coordinator Acceptance（attempt-02）

未割当WAITING Taskにも着手可否と解除条件が表示され、不要な補助文と承認の重複項目が除かれたことをChromeで確認した。依存Taskと一覧へ戻るリンク、空の構成で架空のPRを表示しないことも確認した。390px／768px／1440pxのいずれも横はみ出しなし。WorkerのTypecheck、Lint、Build、Render 31件、Logic 14件、Repository Test 13件、差分検査が成功。Webの対象5 Pathをcommit `8523433`に記録した。
