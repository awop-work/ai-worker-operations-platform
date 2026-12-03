# AWOP-09-19-C19-R12: 解析完了後の下書き自動表示

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：requirements/09-interface-and-artifacts.md §14.3、利用者追加指示
- 対応AC：該当なし（利用者追加指示）
- 依存：AWOP-09-19-C19-R11

## 目的

進捗が下書き確認待ちになっても、下書き本体を手動再取得するまで表示せず、モーダルも開いたままになる不具合を修正する。

## Write Scope

- Web: src/app/project-maps/project-maps.tsx、tests/project-maps/interaction.integration.test.ts。
- Control Plane: 下書き詳細のroute-shared.ts、tests/baseline-analysis-api/route.test.ts（相対パスの誤検出修正）。
- 対象Ticket・Summary・README・実行順、要件09の該当箇所。

## 受け入れ条件

- [x] 選択中RepositoryのDRAFT_REVIEWを受け取ったら、同じBindingにつき一度だけ最新の下書きを取得する。
- [x] モーダルを閉じて下書きを表示する。モーダルを表示していた場合は下書き欄へフォーカス・スクロールする。既に表示された下書きの編集内容を自動取得で上書きしない。
- [x] 取得失敗をモーダルの裏に隠さず、手動で再取得できる。Repository切替・離脱後の遅延応答は既存のScope fenceで破棄する。
- [x] 解析開始・下書き保存・提出・確定は自動実行しない。
- [x] 関連55件、型検査、対象Lint、diff check成功。ローカルWebへ反映する。
- [x] `[id]/page.tsx`形式の相対パスを絶対パスと誤判定しない。下書きと履歴を取得でき、絶対パス・秘密値は引き続き拒否する。
- [x] アクセス時・Repository切り替え時の下書き確認待ちはモーダルを自動表示しない。未分析と分析中はモーダルを表示し、登録済みはマップを表示する。閉じたモーダルは再取得だけで再表示しない。

## 検証と制約

進捗更新からの自動取得、モーダル終了、下書き内容の反映、取得失敗後の明示再試行、既存の切替・離脱・古い応答の破棄を確認した。実画面操作はComputer UseのnoWindowsAvailableにより最終確認できていない。解析の再実行・下書きの確定・DB変更・Runner更新・Commit・Push・PRは行っていない。

受入記録：[Summary](../../summaries/tickets/09-interface-and-artifacts/AWOP-09-19-C19-R12/20261006T202243Z-root-acceptance.md)。

追加修正では、詳細応答の検査がコードグラフの相対パス内の `]/` を絶対パスと誤判定する原因を特定した。検査の区切り判定を修正し、詳細GETと履歴取得を含む関連7件、Control Planeテスト対象の型検査・対象Lintを確認した。保存済み下書きは読み取りのみでサーバー応答作成とWeb検証を通過した。起動中のローカルControl Planeへ反映済み。画面上での再取得操作は引き続きnoWindowsAvailableで未確認。
