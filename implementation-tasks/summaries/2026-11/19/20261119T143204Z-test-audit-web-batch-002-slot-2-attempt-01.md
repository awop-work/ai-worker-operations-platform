# test-audit-web-batch-002 実行Summary

- Task: test-audit-web-batch-002
- Worker: slot-2
- Attempt: fef8b11c-f2c4-4519-94f3-4a4aa20ac2ee
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T14:32:04.121Z

## 実行結果

静的調査で対象ファイルの宣言5件を独立に分類：A 5、B 0、C 0、D 0、E 0、F 0、U 0。分類は宣言全体の主要価値を表し、一部のアサーションの重複や実行状態とは区別する。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的読取: 対象テスト、関連UI実装・代替テスト、テスト設定、CI workflow、正式Ticket: 5宣言とループ内ケース、CIへの静的な収集経路を確認。実行禁止のためテストやコマンド実行はしていない。

## Findings

- 報告（未検証）: tests/console-navigation/sidebar.interaction.test.tsx:79「PC menu starts open, keeps the navigation rail, and keeps the same restore button across navigation」— A。初期open、toggleのaria-expanded/controls、縮小後もasideが残りホームlabelと閉状態が整合すること、同一Project内移動後も閉状態とtoggle refが維持され再び開けることを検査。PC開閉と移動中の維持は implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-19-C19-R17-sidebar-collapse.md:20,34-35 の重要フロー。ref同一性自体は内部実装寄り、初期状態の一部は tests/console-navigation/navigation.render.test.tsx:113-132 と重複するが、同テストは縮小→移動→再開の境界を検査しない。
- 報告（未検証）: tests/console-navigation/sidebar.interaction.test.tsx:107「mobile menu closes on navigation and Escape, returns focus, and can recover after viewport changes」— A。初期閉・開、Escape後の閉状態とfocus、ナビゲーションhandlerおよびpathname変更でのclose、PC/mobile間の状態維持・復帰を一つの連続操作で確認。実装の各経路は src/app/projects/[projectId]/layout.tsx:219-268 に対応し、Ticket:20,36 のmobile互換と画面幅変更後の復帰に合致する。
- 報告（未検証）: tests/console-navigation/sidebar.interaction.test.tsx:154「resizing to a closed mobile menu returns focus from the disappearing navigation to the toggle」— A。desktopのnavigation内にfocusがある状態からmobileへ縮小し、閉じたmobile menuとtoggleへのfocusを検査。次のテストは出発点がdesktop toggleであり、消えるnavigation内のfocusという異なる入力条件を代替しない。src/app/projects/[projectId]/layout.tsx:223-244 のsidebar contains分岐を検出する。
- 報告（未検証）: tests/console-navigation/sidebar.interaction.test.tsx:177「viewport changes transfer focus between the independent desktop and mobile buttons」— A。desktop toggleをfocusした状態でmobileに変え、その後desktopへ戻し、両方向のfocus先と各focus呼び出しを確認。前のテストのnavigation内focusとは異なり、src/app/projects/[projectId]/layout.tsx:225-227 のoutgoingButton経路を検査する。
- 報告（未検証）: tests/console-navigation/sidebar.interaction.test.tsx:211「collapsed navigation keeps shared links, active locations, labels and settings access」— A。1宣言内でsettings許可true/falseの2反復を行い、各反復内でtasks/gates/mapsの3リンクのhref・label・tooltipを確認し、settings表示可否、tasks/maps/homeの現在位置、移動後の縮小維持、再開を検査する。展開状態のリンク・権限・現在位置は tests/console-navigation/navigation.render.test.tsx:113-154,182-200 に部分重複するが、縮小状態かつ遷移後の同一境界の代替ではない。UI上の表示検査でありサーバー認可の検証ではない。
- 報告（未検証）: 実行経路：package.json:16-17 の通常testは dist-test/tests/*.test.js の直下のみだが、.github/workflows/ci.yml:59-71 は別途 tsconfig.test-render.json:10 のTSXをコンパイルして dist-test/tests の2階層目以降の *.test.js を収集・実行する。対象はその経路に含まれる設計で、skipや到達不能条件は対象宣言に見当たらない。ただしCIジョブ自体の成功や実際の実行結果は未確認。実行可能性とテスト価値は別軸で、A分類はCI実行成功を意味しない。
- 報告（未検証）: 検査はカスタムReact shimの同期effect、合成EventTarget、直接呼び出したhandler、静的markupを用いる（tests/project-dashboard/render-react-shim.ts:126-139、対象:25-67,218-225）。実ブラウザのレイアウト、CSSによる表示、実DOMでのfocus移動や実際のリンククリックは確認しない。異なる検査境界のため、これだけで不要または完全なブラウザ保証とは判定しない。
- 報告（未検証）: 基準は指定の5583733c9cd364f7ea29028c2b09e6de6e3f7992。提示された開始時状態の短縮commit 5583733と整合し、後続変更を示す証拠は見ていないが、現在のHEADや作業ツリーの独立検証は行っていない。以前の監査分類は使用していない。

## Follow-up

- なし
