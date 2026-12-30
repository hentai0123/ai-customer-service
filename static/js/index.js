const chat_form = document.getElementById("chat-form")
const msg_input = document.getElementById('msg-input')
const chat_box = document.getElementById("chat-box")
const stop_btn = document.getElementById("stop-btn")
const clear_btn = document.getElementById("clear-btn")
const send_btn = document.getElementById("send-btn")
let currentController = null;

function xitong(neirong, isError=false){
    const sysmsg = document.createElement("p")
    sysmsg.className =isError ? "error-msg" : "sys-msg" 
    sysmsg.textContent = neirong
    
    chat_box.appendChild(sysmsg)
    chat_box.scrollTop = chat_box.scrollHeight  
}


chat_form.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (currentController) {
    currentController.abort();
    currentController = null;
  }    //踩刹车

  // 生成中防重复提交
    if (send_btn.disabled) return;
    const myController = new AbortController();
    currentController = myController;

    const text = msg_input.value.trim();
    if (!text) {
        msg_input.focus();
        return;
    }

    // 1. 追加用户气泡
    const userMsg = document.createElement("p");
    userMsg.className = "user-msg";
    userMsg.textContent = text;
    chat_box.appendChild(userMsg);

    msg_input.value = "";
    msg_input.focus();
    chat_box.scrollTop = chat_box.scrollHeight;

    // 2. 生成中 UI
    // send_btn.disabled = true;
    stop_btn.disabled = false;
    // send_btn.textContent = "生成中...";
//    clear_btn.disabled = true;

    try {
        // 3. 调用流式接口（POST JSON）
        const response = await fetch("/stream", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ question: text }),
            signal: myController.signal
        });

        // 4. 非 2xx 是普通 JSON 错误，不能当 SSE 读
        if (!response.ok) {
            let errMsg = "请求失败，状态码：" + response.status;
            try {
                const errData = await response.json();
                if (errData && errData.msg) errMsg = errData.msg;
            } catch (e) {}
            xitong("❌ " + errMsg, true);
            return;
        }

        if (!response.body) {
            xitong("❌ 当前浏览器不支持 ReadableStream。", true);
            return;
        }

        // 5. 读取 SSE 并逐字追加
        await readSSE(response);

    } catch (error) {
        if (error.name === "AbortError") {
        xitong("⏹ 已停止生成");
        return;
      }
        xitong("❌ 网络异常：" + error.message, true);
    } finally {
        // 6. 无论成功失败都恢复按钮
        send_btn.disabled = false;
        send_btn.textContent = "发送";
        stop_btn.disabled = true;
//        clear_btn.disabled = false;
        msg_input.focus();
    }
});


function aireply(){
    const div = document.createElement("div")
    div.className = "ai-msg"

    const img = document.createElement("img")
    img.className = "touxiang"
    img.alt = ""
    img.src = "static/img/111.JPEG"

    const aiming = document.createElement("h3")
    aiming.textContent = "AI 客服"

    const aihuifu = document.createElement("p")

    const ganggang = document.createElement("span")
    ganggang.className = "time"
    ganggang.textContent = "刚刚"

    const qipao = document.createElement("div")
    qipao.className = "qipao"

    
    div.appendChild(img)
    div.appendChild(qipao)

    qipao.appendChild(aiming)
    qipao.appendChild(aihuifu)
    qipao.appendChild(ganggang)

    chat_box.appendChild(div)

    msg_input.focus()
    chat_box.scrollTop=chat_box.scrollHeight
    
    return aihuifu
}



stop_btn.addEventListener('click',function(){
    if (currentController) {
    currentController.abort(); // 踩刹车
  }
});

clear_btn.addEventListener("click",function(){


    chat_box.textContent=""
    xitong("已清空聊天记录")
    msg_input.value=""
    msg_input.focus()
    
})

//新增处理流式
async function readSSE(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");

  let buffer = "";
  let aiContentEl = null;

  while (true) {
    const { value, done } = await reader.read();

    if (done) {
      buffer += decoder.decode();
    }
    else {
      buffer += decoder.decode(value, { stream: true });
    }

    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || "";

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith("data:")) continue;

      //去掉 data: 前缀 slice(5) 像 python里的切片 line[5:]
      const dataStr = line.slice(5).trim();

      // [DONE] 不是 JSON，先拦掉
      if (dataStr === "[DONE]") return;

      const data = JSON.parse(dataStr);

      if (data.content) {
        // 第一次收到内容才创建 AI 气泡
        if (!aiContentEl) {
          aiContentEl = aireply();
        }

        // 逐块追加，实现打字机
        aiContentEl.textContent += data.content;
        chat_box.scrollTop = chat_box.scrollHeight;
      }
    }

    if (done) break;
  }
}

msg_input.addEventListener("keydown",function(e){
    if(e.key==="Enter" && !e.shiftKey){
        e.preventDefault()
      chat_form.requestSubmit()}
}
)