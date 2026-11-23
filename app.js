import config from './data/data-minified.json' with {type: 'json'}

document.addEventListener('DOMContentLoaded', () => {
    console.log(config)
    const url = "https://dummyjson.com/products/#";
    let products = [];
    let current = "home";
    function setView(newView){
        if (!newView || newView === currentView){
            return;
        } 
        const previous = document.getElementById(currentView);
        const next = document.getElementById(newView);
        if(previous && next){
            previous.classList.add("hidden");
            next.classList.remove("hidden");
            current = newView;
        }
        fetch().then(response =>{
            if(response.ok){
                return response.json()
            }else{
                throw new Error("Fetching data failed! Unable to pageview")
            }
        }
        ).then(items=>{const categorySet = new Set(items.map(item=>item.category))})
        function renderBrowse(itemList){
            const grid = document.getElementById("productGrid")
            grid.innerHTML = "";
            itemList.forEach(item =>{
                const card = document.createElement("div");
                card.id = item.id;
                card.classname = "bg-white rounded-xl shadow-sm border flex flex-col justify-between hover:shadow-md transition cursor-pointer"
                card.dataset.category = item.category;
                card.dataset.rating = item.rating;
                const itemImg = document.createElement("img")
                itemImg.src = item.thumbnail;
                itemImg.alt = item.title;
                price = document.createElement("p")
                price.textContent = `$${item.price}`
                itemName = document.createElement("p");
                itemName.textContent = item.title;
                card.appendChild(itemImg);
                card.appendChild(itemName)
                card.appendChild(price);
            })
        }
    }
    pages = document.querySelectorAll("article")
    for(const p of pages){

    } 


});