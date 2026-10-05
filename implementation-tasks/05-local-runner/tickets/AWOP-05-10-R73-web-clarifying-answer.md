# AWOP-05-10-R73: Webで確認質問を表示して回答する

- 状態：DONE
- 所有Repository：awop-web
- Environment Profile：none
- Group Branch：coordination/runner-setup-copy-20261002
- Base commit：eaff6424194dd680e292f12e651e405155c3b426
- 優先度：P1
- 見積もり：2人日
- 対応要件：`requirements/03-request-contract.md` §6.1–6.4（開始したWeb入口で質問へ回答する）
- 依存：AWOP-05-10-R72の固定済みGET契約（最終受け入れはR72の実DB検証後）

## 目的

WebのRequest会話で保存済み確認質問を表示し、その質問のIDで回答を送れるようにする。

## Write Scope

- `src/app/request-contract-approval-logic.ts`
- `src/app/request-contract-approval-api.ts`
- `src/app/request-contract-approval.tsx`
- `tests/request-contract-approval.test.ts`
- `tests/request-contract-approval/scope.integration.test.ts`
- `dist/request-intake-web-answer-delivery/`

## 対象

- [x] R72の会話GET `unresolvedQuestions: [{questionId, question, answerMethod}]`を検証して表示する。Webが会話メッセージIDから質問IDを推測しない。
- [x] 複数の未回答質問がある場合、利用者が回答対象を明確に選べるようにし、既存POST `ANSWER`へ選んだ保存済みquestionIdと回答文を送る。未回答がなければ通常メッセージPOSTを使う。
- [x] 再取得／回答送信後に未回答一覧を更新し、対象が解決・変更・失効したとき古いIDで成功表示を出さない。既存承認・Draft UI、表示権限、Webチャット履歴を維持する。

## 対象外

Control Plane／Runner source、承認後Task作成、R2 project-maps、公開依存・配布。

## 受け入れ条件

- [x] 初めて使う人が質問文と回答先を理解でき、Webだけで質問を受けて答え、回答後に未回答表示が更新される。
- [x] 複数質問、回答済み・失効ID、遅延した旧GET、取得失敗、Viewer／無権限で誤送信や虚偽の成功表示をしない。
- [x] R72 exact fixtureを用いたparser・画面interaction検証、対象型検査・Lint・diff checkが通り、最終Sourceとchecksumsを保持する。

## 開始Gate

R72のGET契約が正式Ticketで固定済みならfixtureで先行実装できる。最終受け入れはR72の実DB結果とWeb／API結合後。R2-D1は同Repositoryだが`project-maps`専有で、Scopeは非重複。既存Web差分とHEADを保護する。

## 検証と引継ぎ

既存Request approval testへ意味のあるWeb-only質問・回答・失効ケースを追加する。実HTTP／DBはR72・R71統合受け入れで確認する。Runner CLIへ移動する案内で代替しない。通常Checkoutへの反映、実AI、外部接続、commit/push、配布は行わない。

## Coordinator attempt-01 review and continuation

Attempt-01をpartialで回収。製品差分と検証はゼロ。Workerはsuperpowers:brainstormingの bounded-design 承認Gateを理由に停止したが、利用者は既存計画の実装を明示的に依頼済みで、このTicketはそのWeb-only質問回答を要件・契約・Scope・受け入れ条件まで固定している。Roleと既存の利用者指示をSkillの一般的な承認手順で狭めない。追加の設計承認待ちは作らず、同じTicketで実装を続ける。未確定の製品仕様を勝手に追加しない。明確な仕様矛盾が判明した場合だけ、該当箇所を報告する。

現時点のR72固定GET契約を利用してparser、質問表示と選択、保存済みIDによるPOST回答、回答後の再読込、失効と遅延GETを実装・検証する。初めて使う人に分かる日本語と既存画面の操作構成を守る。R2の未Commit差分を保持し、対象外ファイルへ触れない。TypeScriptと対象Test・Lint・diff checkを実行し、実ソースとchecksum付きhandoffを返す。R72のDB受け入れ待ちは最終acceptance Gateとして残す。

## Coordinator attempt-02 review and continuation

Webの保存済み質問ID parser、複数質問の選択、送信前後の再取得、失効時の送信抑止を回収した。対象21 test、型検査、Lint、checksumはWorker報告上成功。ただし既存`scope.integration.test.ts`の2件が廃止した会話メッセージIDからの質問ID推測を期待して失敗しており、受け入れ条件の既存画面interaction回帰を満たさない。同TestのみWrite Scopeに加え、R72の`unresolvedQuestions`契約でfixtureと期待値を更新し、該当統合suiteを再実行する。R2の変更や他の製品sourceへ触れない。R72実DBとWeb/API結合は引き続き最終受け入れGateとするため、TicketはIN_PROGRESSを維持する。

## Coordinator attempt-03 acceptance evidence

旧message ID推測を期待した統合fixtureを保存済みquestionIdに更新。Workerの型検査、Lint、対象と画面統合36件成功を確認した。R72の実GET専用DB 7件成功後、保持したexact GET fixtureをR73のWeb API clientで解析し、応答全体の一致を確認。R72とR73のfixtureはbyte単位で一致。最終source・test・fixture・checksumを`acceptance-artifacts/AWOP-05-10-R73/attempt-03/delivery/`に保持した。実AI・native BrowserはこのTicketの検証対象外。
