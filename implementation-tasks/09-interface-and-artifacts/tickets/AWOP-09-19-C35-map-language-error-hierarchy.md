# AWOP-09-19-C35: Map画面の名称とError表示

- 状態：DONE
- 優先度：P1
- 見積もり：2人日
- 対応要件：[08](../../../requirements/08-maps.md) 13.1〜13.10、[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.3、利用者の2026-09-27画面指摘
- 親：AWOP-09-19
- 依存：AWOP-09-19-C20
- 所有Repository：`awop-web`

## 目的

Map画面を初見のProject参加者が読める名称にし、取得Errorを通常の画面階層に収める。

## Write Scope

- `src/app/project-maps/project-maps.tsx`
- `src/app/project-maps/project-maps.module.css`
- `tests/project-maps/`

## 対象

- [ ] 「プロジェクトマップ」「基準マップ」「構成マップ」「影響マップ」の主要見出しとTabを、それぞれの保存内容が伝わる日本語に整理する
- [ ] 英語の内部用語・重複した英語／日本語見出しと、操作判断に不要な補助説明を整理する
- [ ] 読込Errorの見出しを通常の見出し階層・文字サイズに収め、理由と再試行操作を明確にする
- [ ] 保存済み状態、下書き、Empty、Unavailableの意味と既存操作を維持する

## 対象外

- Map Domain／API／永続Data、Projectナビゲーションの名称変更（別Ticket）
- Preview ServerのMapデータ追加（C30）

## 受け入れ条件

- [ ] 画面見出し・Tab・Error文言から各情報の意味と現在の状態が分かる
- [ ] Error時の見出しが大きすぎず、再試行へKeyboardで到達できる
- [ ] 保存済み、下書き、Empty、Unavailableの導線と権限境界を壊さない
- [ ] 390px／768px／1440pxで本文とTabが収まり、横はみ出しがない

## 検証

- [ ] Map Render／Interaction／API Test、Typecheck、対象Lint、Build、`git diff --check`
- [ ] CoordinatorのChrome確認（内容のあるMapはC30のPreview完了後に確認）

## 実装メモ

Map APIが保持する内部Contract名は変更しない。内容のあるPreviewはC30が所有するため、C35では既存Component Fixtureを用いた画面検証を行い、C30後にChromeで保存済み状態を確認する。

## Coordinator Review（attempt-01／02）

3 Pathの差分を確認し、Map見出し・Tab・状態・Error・再試行の文言とCSS、Render Testを照合した。WorkerのTypecheck、Lint、Map Test 17件、Build、差分検査は成功。attempt-02はGit index.lockの作成失敗でCommit未完了のためIN_PROGRESSを維持する。同じWeb Group BranchではC9が別Scopeをstageして作業中であり、そのIndexを変更せずC9完了後にC35の3 Pathだけ実体化する。

## Coordinator Review（attempt-03）

3 PathはGroup Branch commit `95159c0`に実体化され、17件のMap Test、Typecheck、Lint、Build、差分検査は成功。しかし通常画面の上部に「保存された構成と影響」／「プロジェクトの構成と影響」の二重見出しと、その直下に不要な説明文が残る。Error画面にも「マップを表示できません」／「プロジェクトの構成を読み込めません」の二重見出しが残る。利用者が再指摘した重複見出しと補助文を対象Scopeで除去し、該当Render Testを更新する。内容のあるMapと3幅のChrome確認はC30後の受入Gateとして残す。

## Coordinator Review（attempt-04）

追加commit `a5f6cbc7668192fc3efed396863ce48e82b3f254`はC35の3 Pathだけ。通常画面とError画面の二重見出し、通常画面の不要な補助文が消え、Render Testでも再発を検出する。WorkerのMap Test 17件、Typecheck、Lint、Build、差分検査は成功。C30の保存済みMap Preview後にChromeで390px／768px／1440pxと状態・再試行を確認して受け入れる。

## Coordinator Acceptance

C30のPreviewで保存済みの基準・下書き、別ProjectのEmpty、取得不可ScenarioをChromeで確認した。390px／768px／1440pxに横はみ出しはなく、Error見出しは390pxで21.6px、再試行Buttonへ到達できる。C35の対象3 Pathと17件のMap Test・Typecheck・Lint・Build・差分検査を踏まえ受け入れる。
