# AWOP-10-35 Control Plane通常checkとDB確認

- Worker: coordinator
- Attempt: 製品Sourceを固定した統合確認
- Outcome: 通常check全工程成功、最終DB Gateは進行中
- Execution Repository: control-plane
- Updated At: 2026-10-23T09:51:05.661243+00:00

## 実行結果

Node24.22.1・npm11.19.1、Source fingerprint `6a926f8b5194af68bbd333892c9d4dad8e167fce92b5d579227ce80a5e443e57`で通常checkの全工程が成功した。対象2,223件中1,965 pass、fail/cancel/todoは0、DB無効の通常実行によるskipは258件。実DBの成功へ読み替えない。

専用コピーには当初Git情報がなく、Compiler準備成功後のArchitecture checkで失敗した。元Repositoryから読み取ったGit情報を専用コピーに用意し、成功済みの生成物を再利用してcheckの残りの定義通りの工程を実行した。Architecture・size・no-classes、Lint、web型検査、通常Test、Next webpack buildがすべて成功した。元RepositoryへのCommit・Branch操作はない。

## 変更Path

検証用Toolとコピーだけを操作した。製品SourceはC7/C8を固定し、C15/C17の後続変更はテストと登録に限定して追跡する。

## 検証

| 対象 | 結果 |
| --- | --- |
| 受領のcommitted replayを含む既存admission | 10 pass、0 mandatory skip |
| Child Receiptのfixture修正後 | 9 pass、0 mandatory skip。受領関連5テーブルとAutomation Settingsのfixture残存0 |
| Human Gate修正後のC2＋Browser | 12 pass、0 mandatory skip |
| 重複2ケース削除の所有コピー案 | C2 2 pass、0 mandatory skip。登録済みの最終Sourceは最終Gateで確認 |
| Generationのproduction fence・復元・失敗時cleanup | 3 pass、0 mandatory skip。旧wrapper-only suiteは削除済み |
| R4の現行／期限切れ停止証明と拒否 | 15 pass、0 mandatory skip |
| WAITINGの公平な2 turnを使う修正案 | 3 pass、0 mandatory skip、受領関連fixture残存0。実際の最終Sourceは最終Gateで確認 |

## Findings

通常checkの現状計測はPrisma生成2.20秒、alias-tool0.93秒、maintenance4.40秒、remaining29.50秒、control-plane test emit119.45秒、web noEmit34.71秒、通常Test283.63秒、Next build68.89秒だった。npmの入れ子の時間は重複するため合算しない。同時に他の局所作業も動いていた1回の観測であり、過去のHosted CIとの改善率にはしない。4 emitの診断責務、check内のcompiled再利用と明示Prisma生成の所有者を維持した。

初期DB検証ではPrisma Clientの借用をread-onlyと記録したが、resetがClientを再生成するため正確ではなかった。並列検証で生成物が競合した2実行は成功扱いにしていない。共有生成物を現行Schemaと既存engineで再生成して構文とconstructor読み込みを修復し、その後はmutable Prisma packageとreset生成先を検証ごとに所有した。再実行で共有Clientのbefore/after hash一致も確認した。過去の実際のpass件数は保持するが、read-only隔離の証拠には使わない。最終必須DB Gateは修正後の隔離方法で実行する。

## Follow-up

最終Sourceの22ファイルCritical、変更に対応する定期Gate全体のblock、専用Human Gate owned-schema bodyを確認する。通常Testの収集と生成物の一致を確認し、テスト専用の後続変更を、製品Sourceの全体回帰を理由なく繰り返す理由にしない。Jev正式受入とHosted CI／署名公証は別であり、この記録では完了扱いにしない。
