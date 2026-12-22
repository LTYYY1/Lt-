<script setup lang="ts">
const emit=defineEmits<{text:[value:string]}>()
let voice:any
const active=ref(false),notice=ref('')
function speak(){
 if(active.value){voice?.stop();return}
 const api=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition
 if(!api){notice.value='此浏览器暂不支持语音识别，请使用手机键盘上的麦克风。';return}
 try{
   voice=new api()
   voice.lang='zh-CN'
   voice.onresult=(e:any)=>{emit('text',e.results[0][0].transcript);notice.value='已转成文字，请核对后再保存。'}
   voice.onend=()=>active.value=false
   voice.onerror=()=>{notice.value='这次没有听清，请重试或使用键盘输入。';active.value=false}
   voice.start()
   active.value=true
   notice.value='正在听…'
 } catch {active.value=false;notice.value='无法启动语音，请使用键盘输入。'}
}
onBeforeUnmount(()=>{if(voice){voice.onresult=null;voice.abort()}})
</script>
<template>
<details>
 <summary>说一说 · 语音转文字</summary>
 <p>浏览器可能把声音交给其语音服务处理。请避免说出私人信息。</p>
 <button type="button" class="btn btn-ghost" @click="speak">{{active?'结束录音':'同意并开始说话'}}</button>
 <span role="status">{{notice}}</span>
</details>
</template>
