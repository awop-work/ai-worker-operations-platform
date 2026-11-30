# web-preview-browser-contract-fix 実行Summary

- Task: web-preview-browser-contract-fix
- Worker: slot-1
- Attempt: 248be800-4269-4da5-9389-c42b4abec2fc
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-10-28T08:05:12.629Z

## 実行結果

現行の preview ソースを読み取り専用で照合し、指定された3ファイルの SHA-256 が一致することを確認した。過去の実行記録、独立レビュー、Coordinator のブラウザー結果を指定された runtime に見つけられず、検証結果と現行ソースの対応は確認できなかった。

## 変更Path

- なし

## 検証

- shasum -a 256 tests/preview/browser-smoke.ts tests/preview/fixtures.ts tests/preview/server.ts: 3ファイルすべてが契約に記載された現行 SHA-256 と一致。
- git status --short; git diff --stat: preview の3ファイルを含む70ファイルに既存の未コミット差分がある。今回の作業では変更していない。
- 指定された runtime 証跡の読み取り: 仕様リポジトリ直下の指定パスには存在せず、確認したホスト側候補にも runtime は見つからなかった。証跡のハッシュ、過去の strict TypeScript・lint・diff、独立レビューおよびブラウザー結果は未確認。

## Findings

- 報告（未検証）: Request smoke は、所有者の初回表示と詳細からの復帰、別ユーザー、別 Project の各一覧で mine タブの出現と選択状態を待ち、一覧と詳細の可視性を確認している。待機は状態のポーリングであり、固定時間待機による同期ではない。
- 報告（未検証）: 保存済み fixture の relation は IMPORTS で、ブラウザー assertion は codeGraph パネル内の SVG に両端のラベルがあることを確認する。draft、保存済み baseline、impact、empty、error、キーボード操作の確認もソースに残っている。
- 報告（未検証）: conversation の応答状態、member の作成者属性、role と privacy の確認、saved/draft Map シナリオ、class を使わない CDP 実装を確認した。preview 以外にも既存差分があるが、この検証だけでは各差分の作業者や対象タスクへの帰属は判定できない。
- 報告（未検証）: Coordinator のブラウザー実行は、契約上、外部ネットワークを遮断した合成データの scratch harness に限定される。チェックイン済み harness の実行結果や実サービス・本番の認可検証を示すものではない。

## Follow-up

- 指定された runtime 証跡の実際のホスト上の場所を提示してください。証跡の内容とハッシュを確認できれば、過去の検証結果と Coordinator のブラウザー結果を現行ソースに照合できます。
