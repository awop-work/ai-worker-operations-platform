# web-preview-saved-map-review 実行Summary

- Task: web-preview-saved-map-review
- Worker: slot-1
- Attempt: 1198d726-b7be-4991-b4ee-6653bf09e981
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-10-28T05:20:53.418Z

## 実行結果

現行 smoke は保存済み Map の内容表示の検証を失っています。下書き確認とタブ選択は維持されています。別の下書きなし fixture を追加すれば、production UI や parser を変更せずに保存済み表示を検証できます。これはソース上の判断であり、ブラウザ実行による確認はしていません。

## 変更Path

- なし

## 検証

- shasum -a 256 tests/preview/fixtures.ts tests/preview/browser-smoke.ts src/app/project-maps/project-maps.tsx: 3ファイルとも契約に指定された SHA-256 と一致。
- git show HEAD:tests/preview/browser-smoke.ts: 旧 smoke の Map flow を読み取り、現行版と比較。Git は一時キャッシュ作成の警告を出したが、対象内容は取得できた。

## Findings

- 報告（未検証）: 観測事実: 旧 smoke は baseline で「バージョン 3」「map-preview-draft」、codeGraph で「リポジトリ構成」「Project Dashboardの表示と操作」「未確認」、impact で「変更の影響」「Preview依頼の確認」「Project Maps画面」を待っていた。現行の tests/preview/browser-smoke.ts:637 は「構成マップの下書きを確認」「下書きのバージョン」「preview-draft-commit」を待ち、codeGraph と impact は aria-selected のみを確認する。保存済み baseline・graph・impact の内容 assertion が失われたことは差分から確認できる。旧 assertion が当時実際に成功したかは未検証。
- 報告（未検証）: 観測事実: tests/preview/fixtures.ts:298 の CURRENT response は保存済み codeGraph と impactMap を含む一方、repositoryView は DRAFT_REVIEW と draft 参照を返す。project-maps-api.ts の getPage は draft 詳細を取得し、project-maps.tsx:970,1042-1059 は取得済み draft があれば、選択タブにかかわらず DraftEditor を表示する。したがって現在の成功 fixture でのタブ選択は、保存済み内容の描画を証明しない。Map・dashboard・roles・draft の 200、空状態、503、矢印キーによる選択状態の確認は残る。
- 報告（未検証）: 観測事実: 現行 UI のタブ名は baseline が「リポジトリ構成」、codeGraph が「コードグラフ」、impact が「変更履歴」(project-maps.tsx:78)。baseline は選択 repository の CURRENT codeGraph から FILE／DIRECTORY のツリーを描画し、保存ID・基準コミットも表示する。impact は impactMap のノード名と説明を表示する (同:205-230,292-320)。旧 smoke の文言をそのまま戻しても現行 UI に適合しない。
- 報告（未検証）: 観測事実: 現行 fixture の graph 関係は CONSUMES であり、code-graph.tsx:9-10 は IMPORTS／CALLS のみを表示する。そのため現行データでは「コードの依存関係はまだ登録されていません。」となり、実際の辺は表示されない。また MapVersionCard は unconfirmedItems や関係の状態を描画しないため、旧「未確認」assertion から未確認項目の現在の表示を復元できない。
- 報告（未検証）: 提案: 既存の draft シナリオを残し、別の保存済みシナリオで currentMapRead の repositoryView を analysisStatus: CURRENT、draft: null とする。projectId、選択 repository、CURRENT root、既存の codeGraph／impactMap と各必須フィールドを維持する。parser は DRAFT_REVIEW と非 null draft の同値、選択 repository の存在と各 version の repository 一致、CURRENT state の root と少なくとも1 version を要求する (project-maps-logic.ts:567-665)。draft だけを null にして DRAFT_REVIEW を残す response は無効。
- 報告（未検証）: 提案: 保存済み scenario では #map-panel-baseline 内に「map-preview-current」「preview-base-commit」「project-dashboard.tsx」を確認する。#map-tab-codeGraph を選択後、#map-panel-codeGraph 内の「コードの依存関係」と保存IDを確認する。実際の graph 辺まで検証するなら fixture の既存 relationKind を IMPORTS にし、「読み込み 1件」の aria-pressed=true と svg[aria-label="読み込み関係のグラフ"]、または details の「関係一覧」を開いて両端の名前を確認する。現行 FILE ノードは path、MODULE ノードは displayName で表示される (code-graph.tsx:12-21,40-65)。
- 報告（未検証）: 提案: #map-tab-impact を選択し、#map-panel-impact 内の「map-preview-impact」「Preview依頼の確認」「Project Maps画面」を確認する。各 assertion は tabpanel に限定し、選択された repository は select[aria-label="表示するリポジトリ"] の value が repository-preview であることも確認すると、別領域の文字列による誤検出を避けられる。
- 報告（未検証）: API 上の注意: preview server は GET /api/projects/:id/maps に fixture.mapRead を返し、draft 参照がある場合の GET /baseline-drafts/:id は { draft, history } を返す (tests/preview/server.ts:454-463)。下書きなし scenario では getPage は draft endpoint を呼ばないため、その 200 を要求せず、既存 draft scenario で引き続き検証する。dashboard 200 は先行する dashboard 遷移の証拠であり、Map 内容の証拠ではない。
- 報告（未検証）: 限界: tests/preview/fixtures.test.ts:82-87 は配列長などを確認するが、ブラウザでの保存済み描画は保証しない。requirements/08-maps.md:32,76 と requirements/12-acceptance-scenarios.md:109-111 は Map と下書き確定前の区別を示すが、現行画面に未確認項目の詳細表示が必須かどうかは、この調査範囲だけでは判断していない。ブラウザ、テスト、DB、ネットワークは使用していない。

## Follow-up

- なし
