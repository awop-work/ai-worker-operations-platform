# タスク作成ルールの不整合・未検証事項

確認日: 2026-10-08

[タスク作成ルールの整理](task-creation-rules-review-20261008.md)について、要件、現行AI指示、Protocol、Runner、Control Planeを照合した。Runtime、DB、配布物は変更していない。修正案は実装済みでも新たな確定仕様でもない。

「再現済み」は、今回の実返答またはインストール済みRunnerのProtocol検証器で確認したもの。「コード確認」は、処理の条件を確認したもの。「要追加検証」は、実際の画面・非同期処理・AI判断を含む検証が残るもの。検証器が仕様通り拒否するケースも、AIに生成条件が伝わらなければ作成フローの不整合になる。

## 優先して揃える条件

| ID | 条件 | 食い違いと起こること | 確認状況 | 修正・整理の方向 |
| --- | --- | --- | --- | --- |
| R01 | 対象外リポジトリを変更しない | AIが対象外をforbiddenScopeに入れると、対象Repository内だけを許す仕様検証で停止する | 今回の実返答で再現済み | 対象外はRepository別判定で表し、forbiddenScopeを対象内に限定するとAIに明示する。禁止指定のために対象を増やさない |
| R02 | Next.jsの動的ルートを変更する | Mapでは`app/[id]/page.tsx`が有効だが、Contractは角括弧をワイルドカードとして拒否する | 検証器で再現済み | MapとContractで実在パスの解釈を揃える。パターンによる許可範囲拡大とは区別する |
| R03 | 仕様を複数行で書く | 会話本文は改行可、Contractの目的などは改行を含む制御文字を拒否する。AI指示にはこの表現制約がない | 検証器で再現済み | 仕様の項目ごとに許す書式を統一する。複数の条件は配列要素で表すなど、AIにも明示する |
| R04 | コードグラフで見つけた関数を変更する | 影響確認ではSymbol/Entry PointのNodeを引用できるが、ContractのrequiredChangesはFILE/DIRECTORYのNodeだけを検証する。AI指示は変更根拠に使うNode種別を明確に区別していない | 検証器で再現済み | 関数の根拠と変更ファイルの根拠を区別し、Contractでは対応するFile Nodeを引用する。File Node未提供なら理由を明示する |
| R05 | ディレクトリ全体と内部のファイルを列挙する | `src`と`src/page.tsx`を同じ許可範囲に入れると、同一範囲内の親子重複として拒否される。AI指示はこの重複禁止を明示していない | 検証器で再現済み | 必要最小限の重複しない範囲を生成させる。既存検証を緩める前に、AIが契約形式に合う範囲を書けるようにする |
| R06 | 許可ディレクトリ内に変更禁止領域を設ける | `src`を許可し`src/private`を禁止する表現は、差し引きではなく競合として拒否される | 検証器で再現済み | 現行形式では禁止領域と重ならない具体的な許可範囲にする。差し引き表現の導入は実行側にも関わる別の仕様判断 |
| R07 | パス末尾にスラッシュを書く | Contractは`src/`を`src`に正規化する一方、requiredChangesのパス検証は末尾スラッシュを拒否する。同じ見た目の指定で判定が食い違う | 検証器で再現済み | 正規パスの形式を共通にする。AIにも末尾スラッシュを付けない形式を伝える |
| R08 | マップがない候補を対象外にする | AI指示は判断不能な候補を残したDraftを禁止する。一方、検証器はマップ未提供の候補をNO_CHANGEとしたDraftを受理できる。形式検証だけでは、その判定が根拠を持つか分からない | 非変更候補の受理は再現済み。意味判断は要追加検証 | 必要なMap不足と、依頼から明確に対象外と判断できる候補を区別する。「未提供だから対象外」「全候補のMapがないから停止」の両方を避ける |
| R09 | システムの取得問題で進められない | AIに利用者へ技術情報の提出を求めないよう指示する一方、CLARIFYINGには必ず1件以上の人への質問が必要。システム待機を表すDecisionがない | 空質問の拒否は再現済み。AIの実返答は要追加検証 | 通常返答・取得失敗表示で扱える条件と、利用者の判断が必要な条件を分ける。不要な確認事項を作って進行を止めない |
| R10 | 文書修正などを人が目視検証する | Contractは検証1件以上を必須とし、種別はTEST/TYPECHECK/LINT/BUILDのみ。MANUALや文書レビューを直接表す種別はない | MANUALの拒否は再現済み | 何をTaskとして受け付けるかと検証方法を整理する。目視検証を偽のTESTとして記載して形式だけ通さない |
| R11 | 長い返答や長い会話を続ける | Conversation Resultの本文は最大64,000文字だが、次のContextの各会話本文は最大8,192文字。会話は全履歴を再構成し、256件上限もある。保存可能な履歴が次の処理では拒否され得る | 8,193文字Contextの拒否は再現済み。保存・再送全体はコード確認 | 入力保存、AI出力、履歴再構成で同じ条件を持つ。上限超過を保存後に初めて発見しない。黙って履歴を削らず、明示的な扱いを設計する |

R04はコードグラフを使えないという意味ではない。影響確認の参照と変更許可の参照で、引用するNodeの種類が違う。R08もマップがない全候補を拒否すべきという意味ではない。関係のない候補の不足だけで、必要なTaskを止めない条件が必要になる。

R11は完全Map Snapshotの16KB/64KB切捨てを撤廃した変更とは別であり、会話の長さと件数の問題である。

## 非同期の状態と判定に残る懸念

| ID | 条件 | コードから分かること | 残る検証・判断 |
| --- | --- | --- | --- |
| R12 | 普通のチャットで複数の質問にまとめて答える | APIがansweredAtを付けるのは、questionIdを指定したANSWER。Draft提出時の解決処理も現在のANSWERやansweredAt付き確認事項を対象とする。会話からAIが回答済みと判断しただけでは、同じ状態になるとは限らない | 通常メッセージ、複数質問への一括回答、内容不足の回答、回答後のAI停止を分けて、画面の回答済み表示・Context・サーバーの未回答判定を照合する。本文の意味判断と単なる回答受付を混同しない |
| R13 | AIが返答を作っている間に別リポジトリのMapが更新される | サーバーは変更対象だけでなく、全許可候補のMap・Evidenceを含むContext全体を受信時に再照合し、不一致をSTALEとして拒否する | 失効拒否自体は必要な安全策。対象に無関係な変更でも失効する範囲と、画面での理由表示・再取得・再送手順を検証する。古いMapを無条件に受理する修正にはしない |
| R14 | 仕様承認後にRunnerへの依頼が失敗する | approveRequestContractは承認を保存した後、TASK_CONTRACT_APPROVALをRunnerへdispatchする。仕様承認と初期Task作成は一つの完了状態ではない | 承認済み・計画待ち・計画失敗・Task作成済みを区別できるか、再開時に再承認や二重Taskを起こさないかを実際の失敗条件で検証する |
| R15 | 新規作成と既存変更、調査と実装を混同する | Directory Nodeは新しい子パスの根拠に使えるが、requiredChangesには新規/既存の区分がない。またExplore Taskを許す要件に対し、Draftには具体的な変更範囲とMap根拠が必要 | 実在未確認のファイルを「既存」と主張しないか、読み取り調査の範囲を変更許可として広げないか、調査依頼だけでも妥当なContract/Taskを作れるかを確認する |

## エラーの説明と次の操作

現在は、Runnerの形式不整合・パス拒否・秘密候補などが同じPAYLOAD_INVALID表示になる。サーバー側でもSPECIFICATION_INVALIDでは、AI本文を残したまま共通の保存失敗文言を加える。AIが「承認待ち」と書けば、保存拒否の説明と同じ返答内で矛盾する。

利用者の未回答、AIの契約形式不備、取得失敗、古い状態、実際の安全性拒否では、利用者が取る操作が異なる。理由を一律に「追加メッセージを送る」にしない。画面の承認可否は保存された状態で決め、既知の検査段階・項目・理由コードを用いて説明する。秘密値や生のAI出力をエラー表示へ出さない。

## 確認の順序

1. R01〜R07の生成形式をAI指示・共通検証・実行側で揃える。今回の実返答と正当なPathで回帰確認する。
2. R08〜R12について、必要な人の判断とシステムの状態を明確にする。不要な質問、根拠なしの対象除外、保存後に初めて発覚する入力超過を防ぐ。
3. R13〜R15とエラー表示を含め、同じ複数Repository条件で依頼→質問→回答→仕様保存→承認→初期Task作成まで検証する。

部品の形式検証と、AI判断の妥当性、画面からTask作成までの成功は別々に確認する。この調査では外部AIの再実行や利用者の新しいRequest/Task作成は行っていない。

## 根拠と局所検証

- 要件: `requirements/03-request-contract.md`の6.1、6.4、6.5。
- Protocol: `runner-api/task-contract-schema.ts`の`parseText`、`parseScopeEntry`、`parseScopeArray`、`parseValidationRequirements`、`parseTaskContractUnchecked`。
- Protocol: `common/repository-scope-assessment.ts`の`parseRepositoryScopePath`、`parseRepositoryImpactAnalysis`、`validateRepositoryScopeAssessment`。
- Protocol: `runner-api/request-intake-contract.ts`のContext本文・件数上限とDecision検証、`runner-api/runner-protocol-contract.ts`の`runnerConversationText`。
- Runner: `src/runtime/request-intake-conversation.ts`のAI指示と出力Parser。
- Control Plane: `src/control-server/request/request-api.ts`の`appendConversationMessage`、`request-intake-context.ts`の`buildRequestIntakeConversation`、`request-intake-result-ingress.ts`のContext再照合・回答解決・保存処理。
- Control Plane: `src/control-server/request/request-plan-control.ts`の`approveRequestContract`、`request-conversation-history.ts`の停止・保存拒否表示。
- インストール済みRunner 0.1.44のProtocolを使い、表中の動的ルート、改行、親子Scope、禁止領域、Graph Node参照、未提供Mapの非変更判定、空質問、MANUAL、長文Context、末尾スラッシュの10条件をローカルの固定Fixtureで確認した。実DBは使っていない。
