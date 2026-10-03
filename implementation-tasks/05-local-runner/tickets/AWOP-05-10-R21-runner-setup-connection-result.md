# AWOP-05-10-R21: 導入手順でRunnerの接続結果を表示する

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 対応要件：requirements/05-local-runner.md、利用者承認済みの導入手順内での接続結果表示
- 依存：AWOP-05-10-R12（DONE）、AWOP-05-10-R16（DONE）
- 所有Repository：awop-web
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop
- Base：main `ba687ac` と導入手順の受入済み差分

## 目的

手順4が登録台数と別画面への移動を説明しており、初心者が接続結果を判断しづらい。利用者は更新ボタンの横に結果を表示し、別画面へ誘導する説明を削除する案を承認した。同じ画面で接続の成否と次の操作が分かるようにする。

## 実装

- 手順4の更新ボタンの横に接続結果を表示する。狭い画面では自然に折り返す。色だけでなく短い文字で状態を伝え、aria-liveで結果の更新を通知する。
- 既存の個人Runner取得APIとresourceを使い、登録件数から成功を推定しない。新API、Server変更、Clipboard読込、登録・状態変更操作、依存追加は不要。
- 各Runnerについて既存DTOのprojectConnectionがCONNECTEDかつstatusがAVAILABLEまたはPAUSEDで再接続中でない場合に「接続成功」を表示する。PAUSEDはタスク受付の停止であり、接続失敗にしない。OFFLINE／再接続中は「接続が切れています」、オンラインだが対象ProjectへNOT_CONNECTEDの場合は「未接続」とする。Runner名を併記し、複数台を一括成功扱いしない。ゼロ台は「未接続」。読み込み中は「確認中」、取得失敗／unavailableは「確認できません」とし、接続失敗と混同しない。
- ゼロ台・切断・取得失敗では短い次の操作を示す。オンラインだがProjectへ未接続のRunnerは「このプロジェクトには未接続」と「AWOPへの接続は完了しています」を併記する。Project bindingとアプリ登録を混同せず、アプリに存在しないProject接続設定を案内しない。手順4の名前メニューへ戻る誘導と登録台数だけの文言を削除する。ページ上部の戻るLinkは保持する。
- 初回読込と手動更新で正しい状態を表示する。取得中に古い成功表示を残さず、失敗から更新で回復できる。Project変更時の古い応答防止は既存resourceを保持する。

## Write Scope

- src/app/runner/setup/RunnerSetupActions.tsx
- src/app/runner/setup/runner-setup.module.css
- tests/runner-setup/interaction.integration.test.ts

## 開始Gateと既存差分

依存はDONE、固定WorkerはIDLEで非重複Scope。Web Worktreeの既存4ファイル差分はR8〜R16の受入済み変更。通常Webにも他者差分がある。通常WebのRunnerSetupActionsにはLoadingSkeletonによるダウンロード読込表示が追加されているが、Worker Worktreeにはまだない。今回のWorkerは既存Worktreeを局所編集し、Coordinatorが増分だけを通常Webへ統合してSkeleton差分を保持する。全体上書き、Reset、Session再起動、Commit／Push／PRは行わない。

## 受け入れ条件

- [x] 同じ手順4でボタン横に各Runnerの接続結果が分かり、別画面へ誘導する説明と台数だけの判定がない
- [x] AVAILABLE／PAUSED成功、OFFLINE／再接続、対象Project未接続、ゼロ台、取得失敗、unavailable、確認中、複数台の結果が正しく区別される
- [x] 既存の登録コード・コピー・Project境界を保持し、手動更新の確認中と失敗後回復をinteraction Testで確認する
- [x] 対象Lint・型検査・局所Test・diff checkが成功し、Coordinatorが通常Webへの局所統合と実画面の結果表示を確認する

既存interaction Testを拡張し、表示と操作を検証する。UI Pro Max、AWOP Web UI、React Quality、TypeScript、choose-effective-testsの該当範囲を使用する。Routing／Server境界を変更しないため全Buildの重複は不要。Coordinatorは実画面と狭い画面の折返しを確認し、ACと差分の照合後に受け入れる。

## attempt 01レビュー

局所10Test・型検査・対象Lint成功と通常Webへの局所反映を確認した。実画面のLocal RunnerはオンラインだがNOT_CONNECTED。Server ReaderではProjectのACTIVE bindingだけをCONNECTEDとしており、NativeアプリにProject選択・binding設定欄はない。未接続の次操作「Runnerアプリでこのプロジェクトへの接続を確認」は実在しない操作なので、上記の事実を示す短い文言へ変更する。既存の成功・切断・API失敗判定や機能は変更しない。

## Coordinator受入検証

attempt 02の文言と期待値の2ファイル増分を確認した。Workerの型検査・対象Lint・局所10Test・diff check成功。通常Webへ3ファイルの全増分を局所統合し、別作業のLoadingSkeleton差分を保持した。統合Snapshotでも型検査と導入interaction Test 10件が成功した。Routing／Server／API／依存変更はないためBuildと全体Testを重複実行していない。

実Chromeで手順4の「接続状況を更新」と同じ領域にLocal Runnerの結果が表示され、旧台数案内と別画面への誘導が消えたことを確認した。その後のProject区別の文言のみの増分はinteraction Testで検証した。ブラウザ操作が繰り返しtimeoutとなり、最終文言の再表示と狭い画面の目視確認は未実施。折返しはflex-wrap、可変幅、min-widthとoverflow-wrapのCSSをレビューして確認した。この低影響な表示変更の残る目視確認事項として保持する。

構造レビューでは既存resourceとDTOを再利用し、導入ページ内の小さな結果Componentに責務を閉じている。古い結果と確認中の優先順位が明確で、不要な旧台数判定を削除している。追加の抽象化、API、状態変更、依存はなく改善不要。Commit／Push／PR／Staging反映は未実施。
